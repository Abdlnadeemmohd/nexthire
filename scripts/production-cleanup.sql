-- NextHire production data cleanup: REVIEW BEFORE RUNNING.
-- Nothing here deletes rows. Part 1 only reports. Part 2 makes reversible changes inside a
-- transaction that ends with ROLLBACK; change it to COMMIT only after checking the output.
-- Run the platform-fee migration (prisma/migrations/20261201_platform_fee_payments) first.

-- ===================== PART 1: REPORT (read-only) =====================

-- Demo/QA accounts (kept for testing; hidden from public listings, exempt from fees)
SELECT email, role, "isTester" FROM "User"
WHERE email LIKE '%@nexthire.cloud' OR "isTester" = true ORDER BY email;

-- Companies created by automated test runs (name ends with a 13-digit timestamp)
SELECT id, name, "createdAt" FROM "Company" WHERE name ~ ' [0-9]{13}$' ORDER BY "createdAt";

-- Users belonging to those test companies
SELECT u.email, u.role, u."isTester", c.name AS company FROM "User" u
JOIN "Company" c ON c.id = u."companyId" WHERE c.name ~ ' [0-9]{13}$' ORDER BY u.email;

-- Paid-plan subscriptions that were activated WITHOUT any real payment (fabricated PAY- ids)
SELECT s.id, u.email, s."planId", s."amountPaid", s.currency, s."paymentId", s.status
FROM "Subscription" s JOIN "User" u ON u.id = s."userId"
WHERE s."planId" <> 'trial' AND s."paymentId" LIKE 'PAY-%' ORDER BY s."startDate";

-- Applications carrying the placeholder "verified candidate" resume instead of a real one
SELECT COUNT(*) AS placeholder_resumes FROM "Application" WHERE "resumeUrl" LIKE '%verified_candidate.pdf%';

-- Users showing the shared stock photo as their avatar
SELECT COUNT(*) AS stock_avatars FROM "User" WHERE avatar LIKE '%photo-1534528741775%';

-- Accounts with elevated roles (check every one is legitimate; self-registration allowed any role before the fix)
SELECT email, role, "createdAt" FROM "User"
WHERE role IN ('PLATFORM_ADMIN', 'COMPANY_ADMIN', 'RECRUITER_MANAGER') ORDER BY "createdAt" DESC;

-- ===================== PART 2: CLEANUP (reversible) =====================
BEGIN;

-- Treat users of automated-test companies as demo accounts: hidden from public pages, no fees.
UPDATE "User" SET "isTester" = true
WHERE "companyId" IN (SELECT id FROM "Company" WHERE name ~ ' [0-9]{13}$');

-- Close jobs posted by demo accounts so they can no longer receive applications.
UPDATE "Job" SET status = 'CLOSED'
WHERE status = 'ACTIVE' AND "recruiterId" IN (SELECT id FROM "User" WHERE "isTester" = true);

-- Remove placeholder resumes and stock avatars (shown as "no resume" / neutral icon instead).
UPDATE "Application" SET "resumeUrl" = NULL WHERE "resumeUrl" LIKE '%verified_candidate.pdf%';
UPDATE "User" SET avatar = NULL WHERE avatar LIKE '%photo-1534528741775%';

-- Subscriptions with fabricated payments are NOT changed here: decide per customer
-- whether to honour or expire them (see the Part 1 report).

ROLLBACK; -- change to COMMIT after reviewing the results above
