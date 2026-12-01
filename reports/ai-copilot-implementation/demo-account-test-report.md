# Demo Accounts: Reset Procedure and Test Report

## Accounts

| Role | Email | Password |
|---|---|---|
| Owner (`PLATFORM_ADMIN`, demo, MFA required) | owner@nexthire.cloud | the initial demo password you chose (set from `DEMO_ACCOUNT_PASSWORD` when the script runs; never stored in the repo) |
| Job seeker (demo) | jobseeker@nexthire.cloud | same |
| Recruiter (demo, "NextHire Demo Company") | recruiter@nexthire.cloud | same |

**Status in staging/production: NOT YET RUN.** I have no access to your databases, so the script must be run by you (commands below). Everything in this report was run on a local PostgreSQL copy of the full schema, seeded with the existing `prisma/seed.js` fixtures.

## How to run it (staging first, then production)

```bash
# Dry run: prints the plan, changes nothing
DATABASE_URL="<db url>" npx tsx scripts/provision-demo-accounts.ts

# Apply (type the password at the prompt so it doesn't land in shell history)
read -s DEMO_ACCOUNT_PASSWORD && export DEMO_ACCOUNT_PASSWORD
DATABASE_URL="<db url>" SECRETS_ENCRYPTION_KEY="<same value as Vercel>" npx tsx scripts/provision-demo-accounts.ts --apply
```

The apply step prints the owner's authenticator setup key **once**. Add it to your authenticator app immediately. Re-running `--apply` issues a new key; that is also how you recover a lost authenticator.

## What the script does

1. **Obsolete demo accounts.** Candidates are the old fixtures (jb1, rc1, rc2, rcm @nexthire.cloud) and any other demo-flagged @nexthire.cloud account.
   - **Deleted** only if the account has no links to real users (applications, messages, unlocks, contact requests, team members), no posted jobs and no real payments.
   - Otherwise **retired**: password removed, sessions revoked, open jobs closed.
   - Real accounts are never touched. Demo-flagged accounts on other domains are only reported.
2. **Demo accounts.** Each is upserted with its role, the demo flag and the new password, and its old sessions are revoked. The script **refuses** if one of these emails belongs to a non-demo account.
3. **Sample data.** One demo company, three active demo jobs (hidden from real users' job search), a candidate profile, and two applications (Interview scheduled / Under review). Idempotent.
4. **Owner security.** TOTP enrolled with a fresh key, and earlier verified sessions cleared.

## Local test results

The setup included the existing seed (7 accounts and fixture companies/jobs) plus two "real" users: **alice@example.com**, who applied to rc1's job, and **bob@example.com**, who has no links.

| Check | Result |
|---|---|
| Dry run prints the plan and leaves the database byte-identical (checksum of all user rows before/after) | PASS |
| rc1 **retired** (not deleted) because a real user applied to its job | PASS |
| rc2, jb1, rcm deleted (fixture-only links) | PASS |
| Alice's application still present after cleanup | PASS |
| rc1 sessions revoked; rc1 has no open jobs | PASS |
| Alice and Bob unchanged | PASS |
| 3 demo accounts with the correct roles, demo flag and password set | PASS |
| 3 demo jobs active; 2 demo applications | PASS |
| Owner MFA enabled | PASS |
| Second `--apply`: no duplicates (6 users, 3 demo jobs, 2 demo applications) | PASS |
| Sign-in with the new password for all three accounts (E2E) | PASS |
| Owner must enter an authenticator code before admin access (E2E and browser) | PASS |
| Demo restrictions: no personal keys, no Gmail, no sending, no AI platform changes (E2E) | PASS |

A bug found during this testing was fixed before the results above: the script used an application status (`APPLIED`) that doesn't exist in the schema.
