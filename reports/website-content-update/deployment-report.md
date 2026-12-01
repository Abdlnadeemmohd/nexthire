# Website content update — deployment report

**Status: NOT DEPLOYED.** Claude could not push to GitHub or reach Vercel from its environment (git push is blocked; no GitHub/Vercel access is connected). The code is committed in your local folder on branch `release/content-security`.

**Production URL (current, unchanged):** https://www.nexthire.cloud

## What this branch contains
Security fixes (account takeover via password reset, admin self-registration, company isolation, sign-in rate limit), fake-functionality removals, SEO fixes, and the new content pages. **No database migration is required** — the Prisma schema is identical to `main`. Platform-fee payments are **not** included (they live on `fix/production-audit`).

## Steps for you
1. Push: `git push -u origin release/content-security`
2. Open the Vercel preview deployment for the branch; check `/pricing`, `/help`, `/faq`, `/contact`, `/privacy`, `/terms`, sign-in and password reset.
3. In Vercel → Project → Settings → Environment Variables (Production and Preview), set:
   - `SUPPORT_INBOX_EMAIL` — the address that should receive support requests (**required**, or the form says it is unavailable)
   - `RESEND_API_KEY` and `FROM_EMAIL` — needed for support and password-reset emails (`FROM_EMAIL` must be on a domain verified in Resend)
   - `NEXT_PUBLIC_APP_URL=https://www.nexthire.cloud` — used in reset links
   - `PASSWORD_RESET_SECRET` — optional; a long random string (otherwise derived from `DATABASE_URL`)
4. Merge into `main` (GitHub pull request, or `git checkout main && git merge release/content-security && git push`). Vercel deploys `main` to production if that is your production branch — check under Settings → Git.
5. After deploy, verify on https://www.nexthire.cloud: footer links, `/contact` sends a test request to your inbox, password reset round trip, `/sitemap.xml` lists the new pages.

## Pre-deployment checklist
| Item | Status |
|---|---|
| Production build | ✅ Passes |
| Type-check | ✅ Passes |
| Unit tests | ✅ 5/5 |
| Database migration needed | ✅ None |
| Secrets committed | ✅ None (`.env` is git-ignored; only `.env.example` with empty values) |
| GitHub repo connected to Vercel / production branch / build settings / domain | ❓ Not verifiable from here — check in Vercel |
| Email env vars (`SUPPORT_INBOX_EMAIL`, `RESEND_API_KEY`, `FROM_EMAIL`) | ❌ Unknown — required for support + password reset |
| Push to GitHub | ❌ Pending (your action) |
| Vercel deployment | ❌ Pending |
| Post-deploy smoke test on production | ❌ Pending |
| Live payments | ⛔ Not part of this release |
