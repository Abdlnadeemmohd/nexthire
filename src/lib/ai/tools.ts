import { prisma } from "@/lib/prisma";
import type { AuthUser } from "@/lib/auth";
import type { ToolSpec } from "@/lib/ai/providers";
import { searchGmail, readGmail } from "@/lib/gmail";
import { logAuditEvent } from "@/lib/audit/auditLogger";

/**
 * Tools the copilot may call. Every tool re-checks authorization itself (never trusting the model),
 * is read-only except `draft_email` (which only creates a draft the user must review and confirm),
 * and returns JSON. Nothing here can send email, change statuses, delete data or move money.
 */

export type CopilotKind = "jobseeker" | "recruiter" | "owner";

export function copilotKindFor(role: string): CopilotKind | null {
  if (role === "JOB_SEEKER") return "jobseeker";
  if (role === "RECRUITER" || role === "RECRUITER_MANAGER" || role === "COMPANY_ADMIN") return "recruiter";
  if (role === "PLATFORM_ADMIN") return "owner";
  return null;
}

interface ToolContext {
  user: AuthUser;
  conversationId: string;
  gmailConnected: boolean;
}

interface Tool {
  spec: ToolSpec;
  kinds: CopilotKind[];
  needsGmail?: boolean;
  run: (ctx: ToolContext, args: Record<string, any>) => Promise<unknown>;
}

const obj = (properties: Record<string, unknown> = {}, required: string[] = []) =>
  ({ type: "object" as const, properties, ...(required.length ? { required } : {}) });
const str = (description: string) => ({ type: "string", description });

function parseJsonList(value: string | null | undefined): unknown {
  try {
    return value ? JSON.parse(value) : [];
  } catch {
    return value || [];
  }
}

const professionalProfile = (p: any) =>
  p && {
    skills: p.skills,
    experience: parseJsonList(p.experience),
    education: parseJsonList(p.education),
    certifications: parseJsonList(p.certifications),
    projects: parseJsonList(p.projects),
    languages: p.languages,
  };

async function recruiterCompanyId(ctx: ToolContext): Promise<string> {
  if (!ctx.user.companyId) throw new Error("Your account is not linked to a company.");
  return ctx.user.companyId;
}

const TOOLS: Tool[] = [
  // ---------------- Job seeker ----------------
  {
    kinds: ["jobseeker"],
    spec: { name: "get_my_profile", description: "Read the signed-in job seeker's own profile (headline, summary, skills, experience, education, certifications, projects, preferences).", parameters: obj() },
    run: async ({ user }) => {
      const u = await prisma.user.findUnique({ where: { id: user.id }, include: { profile: true } });
      return {
        name: u?.name, headline: u?.headline, summary: u?.bio, location: u?.location,
        ...professionalProfile(u?.profile),
        preferences: parseJsonList(u?.profile?.preferences),
        hasUploadedResume: !!u?.profile?.resumeUrl,
      };
    },
  },
  {
    kinds: ["jobseeker"],
    spec: { name: "get_my_applications", description: "List the signed-in job seeker's own job applications with status and dates.", parameters: obj() },
    run: async ({ user }) => {
      const apps = await prisma.application.findMany({
        where: { applicantId: user.id },
        include: { job: { select: { id: true, title: true, status: true, company: { select: { name: true } } } } },
        orderBy: { appliedAt: "desc" },
        take: 50,
      });
      return apps.map((a) => ({
        applicationId: a.id, jobId: a.job.id, jobTitle: a.job.title, company: a.job.company.name,
        jobStillOpen: a.job.status === "ACTIVE", status: a.status, skillMatchPercent: a.matchScore,
        appliedAt: a.appliedAt, lastUpdated: a.updatedAt, reviewDueBy: a.slaDeadline,
      }));
    },
  },
  {
    kinds: ["jobseeker"],
    spec: {
      name: "search_jobs",
      description: "Search open jobs on NextHire by keyword, location and remote preference.",
      parameters: obj({ query: str("Keywords: title, skill or phrase"), location: str("City, country or blank"), remote_only: { type: "boolean", description: "Only remote roles" } }),
    },
    run: async ({ user }, args) => {
      const q = String(args.query || "").trim();
      const jobs = await prisma.job.findMany({
        where: {
          status: "ACTIVE",
          // Demo accounts see demo jobs; real accounts see only real jobs.
          recruiter: { isTester: !!user.isTester },
          ...(args.remote_only ? { isRemote: true } : {}),
          ...(args.location ? { location: { contains: String(args.location), mode: "insensitive" as const } } : {}),
          ...(q ? { OR: [{ title: { contains: q, mode: "insensitive" as const } }, { skills: { contains: q, mode: "insensitive" as const } }, { description: { contains: q, mode: "insensitive" as const } }] } : {}),
        },
        include: { company: { select: { name: true } } },
        orderBy: { createdAt: "desc" },
        take: 15,
      });
      return jobs.map((j) => ({
        jobId: j.id, title: j.title, company: j.company.name, location: j.location, remote: j.isRemote,
        employmentType: j.employmentType, experienceLevel: j.experienceLevel, salaryRange: `${j.salaryMin}-${j.salaryMax}`,
        skills: j.skills, url: `/jobs/${j.id}`,
      }));
    },
  },
  {
    kinds: ["jobseeker", "recruiter"],
    spec: { name: "get_job", description: "Read the full details of one job by id.", parameters: obj({ job_id: str("Job id") }, ["job_id"]) },
    run: async ({ user }, args) => {
      const job = await prisma.job.findUnique({ where: { id: String(args.job_id) }, include: { company: { select: { name: true } } } });
      if (!job) return { error: "Job not found." };
      const kind = copilotKindFor(user.role);
      if (kind === "recruiter" && job.companyId !== user.companyId) return { error: "That job belongs to another company." };
      if (kind === "jobseeker" && job.status !== "ACTIVE") {
        const applied = await prisma.application.findFirst({ where: { jobId: job.id, applicantId: user.id } });
        if (!applied) return { error: "That job is not open." };
      }
      return {
        jobId: job.id, title: job.title, company: job.company.name, status: job.status, description: job.description,
        responsibilities: parseJsonList(job.responsibilities), requirements: parseJsonList(job.requirements),
        skills: job.skills, location: job.location, remote: job.isRemote, salaryRange: `${job.salaryMin}-${job.salaryMax}`,
        employmentType: job.employmentType, experienceLevel: job.experienceLevel,
      };
    },
  },

  // ---------------- Recruiter ----------------
  {
    kinds: ["recruiter"],
    spec: { name: "list_company_jobs", description: "List the recruiter's company jobs with status and applicant counts.", parameters: obj({ status: str("Optional: ACTIVE, PAUSED, CLOSED or DRAFT") }) },
    run: async (ctx, args) => {
      const companyId = await recruiterCompanyId(ctx);
      const status = ["ACTIVE", "PAUSED", "CLOSED", "DRAFT"].includes(String(args.status)) ? String(args.status) : undefined;
      const jobs = await prisma.job.findMany({
        where: { companyId, ...(status ? { status: status as any } : {}) },
        include: { _count: { select: { applications: true } } },
        orderBy: { createdAt: "desc" },
        take: 50,
      });
      return jobs.map((j) => ({ jobId: j.id, title: j.title, status: j.status, applicants: j._count.applications, postedAt: j.createdAt, skills: j.skills }));
    },
  },
  {
    kinds: ["recruiter"],
    spec: { name: "list_job_applications", description: "List applications for one of the recruiter's company jobs (professional details only).", parameters: obj({ job_id: str("Job id") }, ["job_id"]) },
    run: async (ctx, args) => {
      const companyId = await recruiterCompanyId(ctx);
      const job = await prisma.job.findUnique({ where: { id: String(args.job_id) }, select: { companyId: true, title: true, skills: true } });
      if (!job || job.companyId !== companyId) return { error: "Job not found for your company." };
      const apps = await prisma.application.findMany({
        where: { jobId: String(args.job_id) },
        include: { applicant: { select: { id: true, name: true, headline: true, profile: { select: { skills: true } } } } },
        orderBy: { appliedAt: "desc" },
        take: 100,
      });
      return {
        job: { title: job.title, requiredSkills: job.skills },
        applications: apps.map((a) => ({
          applicationId: a.id, candidateName: a.applicant.name, headline: a.applicant.headline,
          skills: a.applicant.profile?.skills, status: a.status, skillMatchPercent: a.matchScore, appliedAt: a.appliedAt,
        })),
      };
    },
  },
  {
    kinds: ["recruiter"],
    spec: { name: "get_application", description: "Read one application to the recruiter's company: candidate's professional profile, cover letter and history.", parameters: obj({ application_id: str("Application id") }, ["application_id"]) },
    run: async (ctx, args) => {
      const companyId = await recruiterCompanyId(ctx);
      const app = await prisma.application.findUnique({
        where: { id: String(args.application_id) },
        include: {
          job: { select: { companyId: true, title: true, skills: true, requirements: true } },
          applicant: { select: { name: true, headline: true, bio: true, profile: true } },
          events: { orderBy: { timestamp: "asc" }, select: { type: true, timestamp: true, notes: true } },
        },
      });
      if (!app || app.job.companyId !== companyId) return { error: "Application not found for your company." };
      // Professional information only: no photo, contact details or demographic data.
      return {
        applicationId: app.id, status: app.status, skillMatchPercent: app.matchScore, appliedAt: app.appliedAt,
        job: { title: app.job.title, requiredSkills: app.job.skills, requirements: parseJsonList(app.job.requirements) },
        candidate: { name: app.applicant.name, headline: app.applicant.headline, summary: app.applicant.bio, ...professionalProfile(app.applicant.profile) },
        coverLetter: app.coverLetter, history: app.events,
      };
    },
  },
  {
    kinds: ["recruiter"],
    spec: { name: "recruitment_stats", description: "Pipeline statistics for the recruiter's company: applications by status, per job, and recent volume.", parameters: obj() },
    run: async (ctx) => {
      const companyId = await recruiterCompanyId(ctx);
      const [byStatus, jobs, last30] = await Promise.all([
        prisma.application.groupBy({ by: ["status"], where: { job: { companyId } }, _count: { _all: true } }),
        prisma.job.groupBy({ by: ["status"], where: { companyId }, _count: { _all: true } }),
        prisma.application.count({ where: { job: { companyId }, appliedAt: { gte: new Date(Date.now() - 30 * 86400_000) } } }),
      ]);
      return {
        applicationsByStatus: Object.fromEntries(byStatus.map((s) => [s.status, s._count._all])),
        jobsByStatus: Object.fromEntries(jobs.map((s) => [s.status, s._count._all])),
        applicationsLast30Days: last30,
      };
    },
  },

  // ---------------- Owner ----------------
  {
    kinds: ["owner"],
    spec: { name: "platform_overview", description: "Platform-wide counts: users by role (real vs demo), companies, jobs and applications by status, sign-ups in the last 7 and 30 days.", parameters: obj() },
    run: async () => {
      const day = 86400_000;
      const [usersByRole, demoUsers, companies, jobs, apps, signups7, signups30] = await Promise.all([
        prisma.user.groupBy({ by: ["role"], where: { isTester: false }, _count: { _all: true } }),
        prisma.user.count({ where: { isTester: true } }),
        prisma.company.count(),
        prisma.job.groupBy({ by: ["status"], _count: { _all: true } }),
        prisma.application.groupBy({ by: ["status"], _count: { _all: true } }),
        prisma.user.count({ where: { isTester: false, createdAt: { gte: new Date(Date.now() - 7 * day) } } }),
        prisma.user.count({ where: { isTester: false, createdAt: { gte: new Date(Date.now() - 30 * day) } } }),
      ]);
      return {
        realUsersByRole: Object.fromEntries(usersByRole.map((r) => [r.role, r._count._all])),
        demoAccounts: demoUsers, companies,
        jobsByStatus: Object.fromEntries(jobs.map((r) => [r.status, r._count._all])),
        applicationsByStatus: Object.fromEntries(apps.map((r) => [r.status, r._count._all])),
        newRealSignupsLast7Days: signups7, newRealSignupsLast30Days: signups30,
      };
    },
  },
  {
    kinds: ["owner"],
    spec: { name: "activity_trend", description: "Daily real sign-ups, new jobs and new applications for the last N days (max 90).", parameters: obj({ days: { type: "number", description: "Number of days, default 14" } }) },
    run: async (_ctx, args) => {
      const days = Math.min(Math.max(Number(args.days) || 14, 1), 90);
      const since = new Date(Date.now() - days * 86400_000);
      const [users, jobs, apps] = await Promise.all([
        prisma.user.findMany({ where: { isTester: false, createdAt: { gte: since } }, select: { createdAt: true } }),
        prisma.job.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
        prisma.application.findMany({ where: { appliedAt: { gte: since } }, select: { appliedAt: true } }),
      ]);
      const bucket = (dates: Date[]) =>
        dates.reduce<Record<string, number>>((acc, d) => {
          const k = d.toISOString().slice(0, 10);
          acc[k] = (acc[k] || 0) + 1;
          return acc;
        }, {});
      return { days, signups: bucket(users.map((u) => u.createdAt)), jobsPosted: bucket(jobs.map((j) => j.createdAt)), applications: bucket(apps.map((a) => a.appliedAt)) };
    },
  },
  {
    kinds: ["owner"],
    spec: { name: "revenue_report", description: "Revenue and payment records currently stored on the platform, with notes on what is and isn't live.", parameters: obj() },
    run: async () => {
      const subs = await prisma.subscription.findMany({ where: { planId: { not: "trial" } }, select: { amountPaid: true, currency: true, status: true, paymentId: true } });
      const simulated = subs.filter((s) => s.paymentId?.startsWith("PAY-"));
      return {
        platformFeePayments: "Not live in this release: the one-time platform fee checkout has not been deployed, so there is no platform-fee revenue.",
        paidPlanSubscriptions: subs.length,
        subscriptionsWithSimulatedPayments: simulated.length,
        note: simulated.length
          ? "Subscriptions with PAY- references were activated by the old simulated checkout and did not involve a real charge. Paid plans are now disabled until real checkout exists."
          : "No paid-plan subscriptions recorded.",
        realRevenueCollected: 0,
      };
    },
  },
  {
    kinds: ["owner"],
    spec: { name: "security_overview", description: "Security status: admin accounts and their MFA enrolment, demo accounts, recent suspensions/verification decisions and recent AI tool use.", parameters: obj() },
    run: async () => {
      const admins = await prisma.user.findMany({ where: { role: "PLATFORM_ADMIN" }, select: { id: true, email: true, isTester: true, createdAt: true } });
      const mfa = await prisma.userMfa.findMany({ where: { userId: { in: admins.map((a) => a.id) }, enabledAt: { not: null } }, select: { userId: true } });
      const mfaSet = new Set(mfa.map((m) => m.userId));
      const recent = await prisma.auditEvent.findMany({
        where: { action: { in: ["USER_SUSPENDED", "USER_REJECTED", "USER_VERIFIED", "COUNTRY_FEE_UPDATED", "MFA_ENABLED", "MFA_RESET"] }, timestamp: { gte: new Date(Date.now() - 30 * 86400_000) } },
        orderBy: { timestamp: "desc" },
        take: 30,
        select: { action: true, resourceType: true, timestamp: true },
      });
      return {
        adminAccounts: admins.map((a) => ({ email: a.email, demo: a.isTester, mfaEnabled: mfaSet.has(a.id), createdAt: a.createdAt })),
        adminsWithoutMfa: admins.filter((a) => !mfaSet.has(a.id)).length,
        demoAccounts: await prisma.user.count({ where: { isTester: true } }),
        recentSecurityEvents: recent,
        aiToolCallsLast24h: await prisma.auditEvent.count({ where: { action: "AI_TOOL_EXECUTED", timestamp: { gte: new Date(Date.now() - 86400_000) } } }),
      };
    },
  },
  {
    kinds: ["owner"],
    spec: { name: "system_health", description: "System health: database latency, which integrations are configured (never the secrets), and AI errors in the last 24 hours.", parameters: obj() },
    run: async () => {
      const t0 = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      const dbLatencyMs = Date.now() - t0;
      const since = new Date(Date.now() - 86400_000);
      const [aiCalls, aiErrors] = await Promise.all([
        prisma.aiUsage.count({ where: { createdAt: { gte: since } } }),
        prisma.aiUsage.groupBy({ by: ["errorCode"], where: { createdAt: { gte: since }, success: false }, _count: { _all: true } }),
      ]);
      const set = (k: string) => !!process.env[k];
      return {
        database: { reachable: true, latencyMs: dbLatencyMs },
        configured: {
          emailDelivery: set("RESEND_API_KEY") && set("FROM_EMAIL"),
          supportInbox: set("SUPPORT_INBOX_EMAIL"),
          gmailOAuth: set("GOOGLE_OAUTH_CLIENT_ID") && set("GOOGLE_OAUTH_CLIENT_SECRET"),
          nexthireManagedAi: set("NEXTHIRE_AI_PROVIDER") && set("NEXTHIRE_AI_API_KEY") && set("NEXTHIRE_AI_MODEL"),
          secretsEncryptionKey: set("SECRETS_ENCRYPTION_KEY"),
        },
        aiLast24h: { calls: aiCalls, errors: Object.fromEntries(aiErrors.map((e) => [e.errorCode || "UNKNOWN", e._count._all])) },
        note: "No external error-monitoring service is connected; this covers database and AI errors recorded by NextHire.",
      };
    },
  },
  {
    kinds: ["owner"],
    spec: { name: "support_summary", description: "What is known about support requests.", parameters: obj() },
    run: async () => ({
      stored: false,
      note: "Support requests from the contact form are emailed to the SUPPORT_INBOX_EMAIL address and are not stored in NextHire. If Gmail is connected, use gmail_search on that inbox (for example subject:\"NextHire Support\").",
    }),
  },
  {
    kinds: ["owner"],
    spec: { name: "ai_usage_report", description: "AI usage over the last N days (default 30): requests, tokens and estimated NextHire-paid cost by mode and provider.", parameters: obj({ days: { type: "number", description: "Days, default 30" } }) },
    run: async (_ctx, args) => {
      const days = Math.min(Math.max(Number(args.days) || 30, 1), 365);
      const rows = await prisma.aiUsage.groupBy({
        by: ["mode", "provider"],
        where: { createdAt: { gte: new Date(Date.now() - days * 86400_000) } },
        _count: { _all: true },
        _sum: { inputTokens: true, outputTokens: true, estimatedCostMicros: true },
      });
      return rows.map((r) => ({
        mode: r.mode, provider: r.provider, requests: r._count._all,
        inputTokens: r._sum.inputTokens || 0, outputTokens: r._sum.outputTokens || 0,
        estimatedCostUsd: r.mode === "NEXTHIRE" && r._sum.estimatedCostMicros != null ? r._sum.estimatedCostMicros / 1e6 : null,
      }));
    },
  },

  // ---------------- Shared ----------------
  {
    kinds: ["jobseeker", "recruiter", "owner"],
    spec: {
      name: "draft_email",
      description: "Save an email DRAFT for the user to review. This never sends anything: the user must open the draft, edit it if needed and confirm sending.",
      parameters: obj({ to: str("Recipient email address"), subject: str("Subject line"), body: str("Plain-text body") }, ["to", "subject", "body"]),
    },
    run: async ({ user }, args) => {
      const draft = await prisma.emailDraft.create({
        data: { userId: user.id, to: String(args.to).slice(0, 320), subject: String(args.subject).slice(0, 200), body: String(args.body).slice(0, 50_000), createdBy: "AI" },
      });
      return { draftId: draft.id, status: "DRAFT", note: "Draft saved. It has NOT been sent. The user will review and confirm it." };
    },
  },
  {
    kinds: ["jobseeker", "recruiter", "owner"],
    needsGmail: true,
    spec: { name: "gmail_search", description: "Search the user's own connected Gmail (Gmail search syntax, e.g. 'interview newer_than:30d').", parameters: obj({ query: str("Gmail search query") }, ["query"]) },
    run: async ({ user }, args) => searchGmail(user.id, String(args.query).slice(0, 300), 10),
  },
  {
    kinds: ["jobseeker", "recruiter", "owner"],
    needsGmail: true,
    spec: { name: "gmail_read", description: "Read one message from the user's own connected Gmail by id (from gmail_search).", parameters: obj({ message_id: str("Message id") }, ["message_id"]) },
    run: async ({ user }, args) => readGmail(user.id, String(args.message_id)),
  },
];

export function toolsFor(kind: CopilotKind, gmailConnected: boolean): ToolSpec[] {
  return TOOLS.filter((t) => t.kinds.includes(kind) && (!t.needsGmail || gmailConnected)).map((t) => t.spec);
}

const MAX_TOOL_OUTPUT = 12_000;

/** Runs a tool the model asked for, after confirming it is allowed for this user's role. */
export async function runTool(ctx: ToolContext, name: string, args: Record<string, unknown>): Promise<string> {
  const kind = copilotKindFor(ctx.user.role);
  const tool = TOOLS.find((t) => t.spec.name === name);
  if (!kind || !tool || !tool.kinds.includes(kind) || (tool.needsGmail && !ctx.gmailConnected)) {
    return JSON.stringify({ error: `Tool "${name}" is not available to this account.` });
  }
  let result: unknown;
  try {
    result = await tool.run(ctx, args || {});
  } catch (err: any) {
    result = { error: err?.message || "Tool failed." };
  }
  await logAuditEvent(ctx.user.id, "AI_TOOL_EXECUTED", "AiTool", name, {
    conversationId: ctx.conversationId,
    argKeys: Object.keys(args || {}),
  }).catch(() => {});
  const text = JSON.stringify(result);
  return text.length > MAX_TOOL_OUTPUT ? `${text.slice(0, MAX_TOOL_OUTPUT)}…[truncated]` : text;
}
