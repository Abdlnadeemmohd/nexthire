import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { notificationService } from "@/lib/notifications/NotificationService";
import { logAuditEvent } from "@/lib/audit/auditLogger";
import { assertUserVerified, VerificationRequiredError } from "@/lib/auth/verification";

export const dynamic = "force-dynamic";

export async function GET() {
  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return NextResponse.json(
      { success: false, error: "Unauthorized: Active session required." },
      { status: 401 }
    );
  }

  try {
    if (authUser.role === "JOB_SEEKER") {
      const dbApps = await prisma.application.findMany({
        where: { applicantId: authUser.id },
        include: {
          job: { include: { company: true } },
          events: { orderBy: { timestamp: "desc" } },
          rejection: true,
          interviews: true,
        },
        orderBy: { appliedAt: "desc" },
      });

      const formatted = (dbApps || []).map((a) => {
        const daysDiff = Math.floor(
          (Date.now() - new Date(a.appliedAt).getTime()) / (1000 * 60 * 60 * 24)
        );
        const slaStatus =
          daysDiff > 7 ? "SLA_BREACHED" : daysDiff > 5 ? "NEAR_SLA" : "HEALTHY";
        return {
          id: a.id,
          jobId: a.jobId,
          jobTitle: a.job.title,
          companyName: a.job.company.name,
          companyLogo: a.job.company.logo || null,
          candidateName: authUser.name,
          candidateAvatar: authUser.avatar,
          candidateTitle: authUser.headline || "Candidate Specialist",
          matchScore: a.matchScore,
          status: a.status,
          appliedAt: a.appliedAt.toISOString().split("T")[0],
          daysAwaitingUpdate: daysDiff,
          slaStatus,
          updatedAt: a.updatedAt.toISOString().split("T")[0],
          resumeUrl: a.resumeUrl || null,
          location: a.job.location,
          skills: a.job.skills ? a.job.skills.split(",").map((s) => s.trim()) : [],
          events: a.events,
          rejection: a.rejection,
          interviews: a.interviews,
        };
      });

      return NextResponse.json({
        success: true,
        count: formatted.length,
        data: formatted,
      });
    }

    // For recruiters or admins query applications by company
    if (authUser.role === "RECRUITER" && authUser.companyId) {
      const companyApps = await prisma.application.findMany({
        where: {
          job: {
            companyId: authUser.companyId,
          },
        },
        include: {
          applicant: { include: { profile: true } },
          job: { include: { company: true } },
          events: { orderBy: { timestamp: "desc" } },
          rejection: true,
          interviews: true,
        },
        orderBy: { appliedAt: "desc" },
      });

      return NextResponse.json({
        success: true,
        count: companyApps.length,
        data: companyApps,
      });
    }

    if (authUser.role === "PLATFORM_ADMIN") {
      const allApps = await prisma.application.findMany({
        include: {
          applicant: { include: { profile: true } },
          job: { include: { company: true } },
          events: { orderBy: { timestamp: "desc" } },
          rejection: true,
          interviews: true,
        },
        orderBy: { appliedAt: "desc" },
      });

      return NextResponse.json({
        success: true,
        count: allApps.length,
        data: allApps,
      });
    }

    return NextResponse.json({ success: true, count: 0, data: [] });
  } catch (err: any) {
    console.error("[Applications GET Error]:", err);
    return NextResponse.json(
      {
        success: false,
        error: "Database service temporarily unavailable",
        category: "DATABASE_UNAVAILABLE",
      },
      { status: 503 }
    );
  }
}

export async function POST(request: Request) {
  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return NextResponse.json(
      { success: false, error: "Unauthorized: Please log in to submit applications." },
      { status: 401 }
    );
  }

  if (authUser.role !== "JOB_SEEKER") {
    return NextResponse.json(
      { success: false, error: "Forbidden: Candidate role required to submit applications." },
      { status: 403 }
    );
  }

  try {
    // 1. Enforce strict explicit candidate verification status (PENDING, REJECTED, and SUSPENDED are blocked)
    await assertUserVerified(authUser, "submitting job applications");

    let body: any = {};
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { success: false, error: "Invalid JSON request payload." },
        { status: 400 }
      );
    }

    const { jobId, coverLetter, resumeUrl } = body || {};

    if (!jobId || typeof jobId !== "string") {
      return NextResponse.json(
        { success: false, error: "Job ID is required to apply." },
        { status: 400 }
      );
    }

    // Verify job exists
    const job = await prisma.job.findUnique({
      where: { id: jobId },
      include: { company: true },
    });

    if (!job) {
      return NextResponse.json(
        { success: false, error: "Position not found or no longer available." },
        { status: 404 }
      );
    }

    if (job.status !== "ACTIVE") {
      return NextResponse.json(
        { success: false, error: "This position is no longer accepting applications." },
        { status: 409 }
      );
    }

    // Resolve candidate's verified resume reference
    let candidateProfileResume: string | null = null;
    let candidateSkills: string[] = [];
    try {
      const profile = await (prisma as any).profile?.findUnique?.({
        where: { userId: authUser.id },
      });
      candidateProfileResume = profile?.resumeUrl || null;
      candidateSkills = (profile?.skills || "")
        .split(",")
        .map((s: string) => s.trim().toLowerCase())
        .filter(Boolean);
    } catch {}

    const effectiveResumeUrl = resumeUrl || candidateProfileResume || null;

    // Match score = share of the job's listed skills found in the candidate's profile skills.
    const jobSkills = (job.skills || "")
      .split(",")
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean);
    const matchedSkills = jobSkills.filter((js) =>
      candidateSkills.some((cs) => cs.includes(js) || js.includes(cs))
    );
    const matchScore = jobSkills.length > 0 ? Math.round((matchedSkills.length / jobSkills.length) * 100) : 0;

    // Prevent duplicate active applications (allow re-application if previous is REJECTED or APPLICATION_CLOSED)
    const existingActiveApp = await prisma.application.findFirst({
      where: {
        jobId,
        applicantId: authUser.id,
        status: {
          notIn: ["REJECTED", "APPLICATION_CLOSED"],
        },
      },
    });

    if (existingActiveApp) {
      return NextResponse.json(
        {
          success: false,
          error: "You currently have an active application for this position.",
          category: "DUPLICATE_APPLICATION",
        },
        { status: 409 }
      );
    }

    const slaDeadline = new Date(Date.now() + (job.company.slaDays || 7) * 24 * 60 * 60 * 1000);

    const app = await prisma.application.create({
      data: {
        jobId,
        applicantId: authUser.id,
        status: "SUBMITTED",
        matchScore,
        resumeUrl: effectiveResumeUrl,
        coverLetter: coverLetter || null,
        slaDeadline,
        events: {
          create: {
            type: "STATUS_CHANGED",
            actorId: authUser.id,
            notes: "Application submitted by candidate via NextHire Web Portal",
          },
        },
      },
      include: {
        job: { include: { company: true } },
      },
    });

    const { emitEvent } = await import("@/lib/events/eventEngine");

    // 1. Notify Recruiter in Neon PostgreSQL
    const recruiterRecipientId = job.recruiterId;
    if (recruiterRecipientId) {
      emitEvent({
        type: "RECRUITER_NEW_APPLICATION",
        recipientId: recruiterRecipientId,
        actorId: authUser.id,
        actorName: authUser.name,
        companyId: job.companyId,
        entityType: "Application",
        entityId: app.id,
        title: "New Job Application Received",
        body: `${authUser.name} applied for "${job.title}". Review their verified profile and resume in your candidate pipeline.`,
        ctaText: "Review Applicant",
        ctaUrl: "/recruiter/applicants",
        metadata: {
          jobId,
          jobTitle: job.title,
          applicantName: authUser.name,
          companyId: job.companyId,
        },
      }).catch(() => {});

      // Check job application milestones (5, 10, 25, 50, 100)
      prisma.application.count({
        where: { jobId },
      }).then((totalJobApps) => {
        if ([5, 10, 25, 50, 100].includes(totalJobApps)) {
          emitEvent({
            type: "RECRUITER_JOB_APPLICATION_MILESTONE",
            recipientId: recruiterRecipientId,
            companyId: job.companyId,
            entityType: "Job",
            entityId: jobId,
            title: `🎯 ${totalJobApps} Applicants Milestone for "${job.title}"`,
            body: `Your job posting "${job.title}" has reached ${totalJobApps} total applicants.`,
            ctaText: "Review All Applicants",
            ctaUrl: "/recruiter/applicants",
            metadata: { jobId, jobTitle: job.title, totalApplicants: totalJobApps },
          }).catch(() => {});
        }
      }).catch(() => {});
    }

    // 2. Notify Candidate in Neon PostgreSQL & email
    emitEvent({
      type: "SEEKER_APPLICATION_SUBMITTED",
      recipientId: authUser.id,
      recipientEmail: authUser.email,
      entityType: "Application",
      entityId: app.id,
      title: "Application Submitted Successfully",
      body: `Your application for "${job.title}" at ${job.company.name} was successfully submitted. The hiring team has a 7-day review target.`,
      ctaText: "Track Application",
      ctaUrl: "/applications",
      metadata: {
        jobId,
        jobTitle: job.title,
        companyName: job.company.name,
        slaDeadline: slaDeadline.toISOString(),
      },
    }).catch(() => {});

    // 3. Candidate Application Milestones Check (1, 5, 10, 25)
    try {
      const totalUserApps = await prisma.application.count({
        where: { applicantId: authUser.id },
      });
      if ([1, 5, 10, 25].includes(totalUserApps)) {
        emitEvent({
          type: "SEEKER_APPLICATION_MILESTONE_REACHED",
          recipientId: authUser.id,
          recipientEmail: authUser.email,
          title: `🎯 ${totalUserApps} Application Milestone Reached!`,
          body: `You've submitted ${totalUserApps} applications on NextHire. Keep up the momentum!`,
          metadata: { totalApplications: totalUserApps },
        }).catch(() => {});
      }
    } catch {}

    // 3. Security Audit Logging
    await logAuditEvent(
      authUser.id,
      "APPLICATION_SUBMITTED",
      "Application",
      app.id,
      {
        jobId,
        companyId: job.companyId,
      }
    );

    return NextResponse.json(
      {
        success: true,
        message: "Application submitted successfully to employer pipeline",
        data: app,
      },
      { status: 201 }
    );
  } catch (err: any) {
    if (err instanceof VerificationRequiredError || err.name === "VerificationRequiredError") {
      return NextResponse.json(
        { success: false, error: err.message, status: err.status },
        { status: 403 }
      );
    }
    console.error("[Applications POST Error]:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Failed to submit application to database" },
      { status: 500 }
    );
  }
}
