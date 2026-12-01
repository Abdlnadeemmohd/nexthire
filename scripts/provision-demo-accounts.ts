/**
 * Resets NextHire's demo accounts. Safe by default: prints a plan and changes nothing unless --apply is given.
 *
 *   DATABASE_URL=... DEMO_ACCOUNT_PASSWORD='...' SECRETS_ENCRYPTION_KEY=... \
 *     npx tsx scripts/provision-demo-accounts.ts            # dry run
 *     npx tsx scripts/provision-demo-accounts.ts --apply    # make the changes
 *
 * What it does:
 * 1. Obsolete demo accounts (old seed fixtures, and other isTester accounts on @nexthire.cloud) are deleted
 *    ONLY if they have no links to any real user and no real payments. Otherwise they are "retired":
 *    password removed, sessions revoked, their open jobs closed. Real (non-demo) accounts are never touched.
 * 2. Creates or updates the three demo accounts (owner, jobseeker, recruiter) with the password from
 *    DEMO_ACCOUNT_PASSWORD (never stored in the repo), marks them as demo, and revokes their old sessions.
 * 3. Creates idempotent sample data: a demo company, three demo jobs, a candidate profile and two applications.
 *    Demo jobs are hidden from real users' job listings.
 * 4. Sets up two-step verification for the owner demo account and prints the setup key once, so nobody can
 *    enrol their own authenticator by signing in first. Re-running with --apply issues a new key.
 */
import { prisma } from "../src/lib/prisma";
import { hashPassword } from "../src/lib/auth/password";
import { encryptSecret, isEncryptionConfigured } from "../src/lib/ai/secrets";
import { generateTotpSecret, otpauthUri } from "../src/lib/auth/totp";

const APPLY = process.argv.includes("--apply");
const DEMO_DOMAIN = "@nexthire.cloud";
const DEMO_COMPANY_ID = "00000000-0000-0000-0000-000000000001";

const DEMO = {
  owner: { email: "owner@nexthire.cloud", role: "PLATFORM_ADMIN", name: "Demo Owner", headline: "Platform owner (demo)" },
  jobseeker: { email: "jobseeker@nexthire.cloud", role: "JOB_SEEKER", name: "Demo Job Seeker", headline: "Full-Stack Engineer (demo)" },
  recruiter: { email: "recruiter@nexthire.cloud", role: "RECRUITER", name: "Demo Recruiter", headline: "Talent Partner (demo)" },
} as const;
const KEEP = new Set<string>(Object.values(DEMO).map((d) => d.email));
const OBSOLETE_FIXTURES = ["jb1@nexthire.cloud", "rc1@nexthire.cloud", "rc2@nexthire.cloud", "rcm@nexthire.cloud"];

const DEMO_JOBS = [
  {
    id: "00000000-0000-4000-8000-00000000d001",
    title: "Senior Full-Stack Engineer",
    skills: "TypeScript, React, Next.js, Node.js, PostgreSQL",
    experienceLevel: "Senior",
    category: "Engineering",
    salaryMin: 120000,
    salaryMax: 150000,
    isRemote: true,
    description: "Build and scale the product used by thousands of hiring teams. You'll own features end to end across a Next.js front end and a Node/PostgreSQL back end.",
  },
  {
    id: "00000000-0000-4000-8000-00000000d002",
    title: "Data Analyst",
    skills: "SQL, Python, Tableau, Statistics",
    experienceLevel: "Mid",
    category: "Data",
    salaryMin: 80000,
    salaryMax: 100000,
    isRemote: false,
    description: "Turn recruitment data into clear insights for customers and internal teams. Own dashboards, ad-hoc analysis and data quality.",
  },
  {
    id: "00000000-0000-4000-8000-00000000d003",
    title: "Product Designer",
    skills: "Figma, UX Research, Prototyping, Design Systems",
    experienceLevel: "Mid",
    category: "Design",
    salaryMin: 90000,
    salaryMax: 115000,
    isRemote: true,
    description: "Design simple, accessible hiring experiences for candidates and recruiters, from research to polished UI.",
  },
];

const log = (s: string) => console.log(s);

/** Counts links from a demo account to real (non-demo) users or real money. Any link means: retire, don't delete. */
async function realLinks(userId: string): Promise<string[]> {
  // "Real" = not flagged as demo and not one of the known demo fixture addresses.
  const real = { isTester: false, email: { notIn: [...OBSOLETE_FIXTURES, ...Array.from(KEEP)] } };
  const checks: [string, Promise<number>][] = [
    ["applications by real users to this account's jobs", prisma.application.count({ where: { job: { recruiterId: userId }, applicant: real } })],
    ["applications to real companies' jobs", prisma.application.count({ where: { applicantId: userId, job: { recruiter: real } } })],
    ["messages with real users", prisma.message.count({ where: { OR: [{ senderId: userId, receiver: real }, { receiverId: userId, sender: real }] } })],
    ["candidate unlocks with real users", prisma.candidateUnlock.count({ where: { OR: [{ recruiterId: userId, candidate: real }, { candidateId: userId, recruiter: real }] } })],
    ["contact requests with real users", prisma.contactRequest.count({ where: { OR: [{ recruiterId: userId, candidate: real }, { candidateId: userId, recruiter: real }] } })],
    ["team members who are real users", prisma.user.count({ where: { managerId: userId, ...real } })],
    ["real payments", prisma.subscription.count({ where: { userId, paymentId: { not: null }, NOT: { paymentId: { startsWith: "PAY-" } } } })],
  ];
  const found: string[] = [];
  for (const [label, p] of checks) {
    const n = await p;
    if (n > 0) found.push(`${n} ${label}`);
  }
  return found;
}

async function cleanupObsolete() {
  const candidates = await prisma.user.findMany({
    where: {
      email: { notIn: Array.from(KEEP) },
      OR: [{ email: { in: OBSOLETE_FIXTURES } }, { isTester: true, email: { endsWith: DEMO_DOMAIN } }],
    },
    select: { id: true, email: true, role: true, isTester: true, _count: { select: { jobs: true } } },
  });
  const outside = await prisma.user.count({ where: { isTester: true, NOT: { email: { endsWith: DEMO_DOMAIN } } } });
  if (outside) log(`  note: ${outside} account(s) outside ${DEMO_DOMAIN} are flagged as demo; they are left untouched.`);
  if (!candidates.length) log("  no obsolete demo accounts found.");

  for (const u of candidates) {
    const links = await realLinks(u.id);
    const mustRetire = links.length > 0 || u._count.jobs > 0;
    const reason = links.length ? links.join(", ") : u._count.jobs ? `${u._count.jobs} posted job(s)` : "";
    log(`  ${u.email} (${u.role}): ${mustRetire ? `RETIRE (${reason})` : "DELETE"}`);
    if (!APPLY) continue;
    if (!mustRetire) {
      try {
        await prisma.user.delete({ where: { id: u.id } });
        continue;
      } catch (err: any) {
        log(`    delete blocked by related data (${err?.code || "error"}); retiring instead.`);
      }
    }
    await prisma.$transaction([
      prisma.user.update({ where: { id: u.id }, data: { isTester: true, passwordHash: null } }),
      prisma.session.updateMany({ where: { userId: u.id }, data: { isRevoked: true } }),
      prisma.job.updateMany({ where: { recruiterId: u.id, status: { in: ["ACTIVE", "PAUSED", "DRAFT"] } }, data: { status: "CLOSED" } }),
    ]);
  }
}

async function upsertDemoUsers(passwordHash: string) {
  const ids: Record<string, string> = {};
  for (const [key, d] of Object.entries(DEMO)) {
    const existing = await prisma.user.findUnique({ where: { email: d.email }, select: { id: true, role: true, isTester: true } });
    if (existing && !existing.isTester) {
      throw new Error(`${d.email} exists and is NOT marked as a demo account. Refusing to change a possibly real account.`);
    }
    log(`  ${d.email}: ${existing ? "update" : "create"} as ${d.role}${existing && existing.role !== d.role ? ` (role was ${existing.role})` : ""}`);
    if (!APPLY) continue;
    const data = {
      name: d.name,
      role: d.role as any,
      isTester: true,
      headline: d.headline,
      passwordHash,
      companyId: key === "recruiter" ? DEMO_COMPANY_ID : null,
      location: "Remote",
    };
    const user = await prisma.user.upsert({ where: { email: d.email }, create: { email: d.email, ...data }, update: data });
    await prisma.session.updateMany({ where: { userId: user.id, isRevoked: false }, data: { isRevoked: true } });
    ids[key] = user.id;
  }
  return ids;
}

async function sampleData(ids: Record<string, string>) {
  log(`  demo company ${DEMO_COMPANY_ID}, ${DEMO_JOBS.length} jobs, seeker profile, 2 applications`);
  if (!APPLY) return;
  await prisma.company.upsert({
    where: { id: DEMO_COMPANY_ID },
    create: { id: DEMO_COMPANY_ID, name: "NextHire Demo Company", industry: "Software", location: "Remote", description: "Sample company for NextHire demo accounts. Not a real employer." },
    update: { name: "NextHire Demo Company", description: "Sample company for NextHire demo accounts. Not a real employer." },
  });
  for (const j of DEMO_JOBS) {
    const job = {
      ...j,
      responsibilities: JSON.stringify(["Deliver high-quality work with the team", "Collaborate with product and customers"]),
      requirements: JSON.stringify([`Experience with ${j.skills.split(", ").slice(0, 2).join(" and ")}`, "Clear written communication"]),
      benefits: JSON.stringify(["Flexible hours", "Learning budget"]),
      location: j.isRemote ? "Remote" : "London, UK",
      country: j.isRemote ? "Remote" : "United Kingdom",
      employmentType: "FULL_TIME" as any,
      status: "ACTIVE" as any,
      companyId: DEMO_COMPANY_ID,
      recruiterId: ids.recruiter,
    };
    await prisma.job.upsert({ where: { id: j.id }, create: job, update: job });
  }
  const profile = {
    skills: "TypeScript, React, Next.js, Node.js, SQL",
    experience: JSON.stringify([{ id: "demo-exp-1", company: "Example Software Ltd", role: "Software Engineer", startDate: "2021-03", endDate: "Present", description: "Built customer-facing web features with React and Node.js." }]),
    education: JSON.stringify([{ id: "demo-edu-1", institution: "Example University", degree: "BSc Computer Science", graduationYear: "2020" }]),
    portfolio: "{}",
    resumeScore: 70,
  };
  await prisma.profile.upsert({ where: { userId: ids.jobseeker }, create: { userId: ids.jobseeker, ...profile }, update: profile });
  for (const [jobId, status, score] of [[DEMO_JOBS[0].id, "INTERVIEW_SCHEDULED", 82], [DEMO_JOBS[1].id, "UNDER_REVIEW", 45]] as const) {
    const existing = await prisma.application.findFirst({ where: { jobId, applicantId: ids.jobseeker } });
    if (!existing) await prisma.application.create({ data: { jobId, applicantId: ids.jobseeker, status: status as any, matchScore: score, coverLetter: "I'd love to bring my experience to this role." } });
  }
}

async function ownerMfa(ownerId: string | undefined) {
  log("  owner two-step verification: issue a new authenticator key");
  if (!APPLY || !ownerId) return;
  const secret = generateTotpSecret();
  await prisma.userMfa.upsert({
    where: { userId: ownerId },
    create: { userId: ownerId, encryptedSecret: encryptSecret(secret), enabledAt: new Date() },
    update: { encryptedSecret: encryptSecret(secret), enabledAt: new Date() },
  });
  await prisma.mfaVerifiedSession.deleteMany({ where: { userId: ownerId } });
  log("\n  >>> Add this key to your authenticator app now. It is shown only once and is not saved anywhere else:");
  log(`      Setup key:   ${secret.replace(/(.{4})/g, "$1 ").trim()}`);
  log(`      otpauth URI: ${otpauthUri(secret, DEMO.owner.email)}\n`);
}

async function main() {
  log(APPLY ? "APPLYING demo account reset" : "DRY RUN (no changes). Add --apply to make these changes.");
  const password = process.env.DEMO_ACCOUNT_PASSWORD || "";
  if (APPLY && password.length < 12) throw new Error("Set DEMO_ACCOUNT_PASSWORD (12+ characters).");
  if (APPLY && !isEncryptionConfigured()) throw new Error("Set SECRETS_ENCRYPTION_KEY (the same value the app uses) for owner two-step verification.");

  log("\n1. Obsolete demo accounts");
  await cleanupObsolete();
  log("\n2. Demo accounts");
  const ids = await upsertDemoUsers(APPLY ? hashPassword(password) : "");
  log("\n3. Sample data");
  await sampleData(ids);
  log("\n4. Owner security");
  await ownerMfa(ids.owner);
  log(APPLY ? "Done." : "\nDry run finished. Nothing was changed.");
}

main()
  .catch((err) => {
    console.error(`FAILED: ${err.message}`);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
