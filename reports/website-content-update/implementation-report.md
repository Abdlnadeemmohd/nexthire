# Website content update — implementation report

**Date:** 1 December 2026 · **Branch:** `release/content-security` (deployable without database migration) · also merged into `fix/production-audit` (payments branch)

Testing details: [testing-report.md](testing-report.md) · Deployment status: [deployment-report.md](deployment-report.md)

## Critical problems found during the content audit (fixed)

| Problem | Impact | Fix |
|---|---|---|
| `/api/auth/reset-password` changed any account's password from just an email address | Anyone could take over any account, including the platform admin | Signed, 1-hour, single-use reset links; old request now rejected (HTTP 400) |
| "Forgot password" reset a Firebase password, but sign-in checks NextHire's own password | Password reset never worked for email/password users | Reset now emails a NextHire link; new `/reset-password` page |
| Support form returned "ticket created" but stored and forwarded nothing | Every support request was lost | Requests are emailed to `SUPPORT_INBOX_EMAIL`; success only after delivery |
| Settings → "Update Password" showed success without changing anything | Users believed they had changed their password | Real `/api/auth/change-password` (checks current password, signs out other devices) |
| Settings → "Delete Account" only signed the user out | Users believed their data was deleted | Replaced with "Request account deletion" → support form |
| Settings notification toggles were never saved | Settings appeared to work but didn't | Wired to the existing preferences API (email on/off, digest frequency) |
| LinkedIn / Microsoft / GitHub sign-in buttons only said "not configured" | Decorative buttons | Removed; Google sign-in kept |
| Help Center displayed hard-coded sample support tickets | Fake data shown as real | Help Center rebuilt |
| Privacy Policy claimed "GDPR & CCPA Compliant"; Cookie Policy described analytics cookies | Unverified compliance claim; inaccurate disclosure | Rewritten to match actual behaviour |

## Pages

| # | Area | Route | What was done |
|---|---|---|---|
| 1 | Privacy Policy | `/privacy` | Rewritten: 13 sections covering collection (account, jobseeker, recruiter/company, resumes, messages, payments, device), cookies, use, **candidate sharing with recruiters (applications + discoverable profiles, on by default)**, service providers (Vercel, database, Firebase, Cloudinary, Resend, Google Fonts; Razorpay on payments branch), security (no certifications claimed), international transfers, retention, rights (incl. India DPDP Act 2023), children (18+), changes, Grievance Officer |
| 2 | Terms of Service | `/terms` | Rewritten: 17 sections including platform description (no employment guarantee), registration and verification, jobseeker/recruiter responsibilities, job posting rules and prohibited content, platform fees, **7-day refund policy**, suspension/termination, IP, third parties, availability, limitation of liability, indemnification, disputes and governing law (placeholder), amendments |
| 3 | Cookie Policy | `/cookies` | Rewritten with the actual cookie/storage table; states no analytics/advertising cookies |
| 4 | Help Center | `/help` | 37 searchable articles in 5 categories (Getting Started, Jobseeker, Recruiter, Payments and Billing, Account and Security), expandable answers, related articles, deep links (`/help#reset-password`), contact CTA. Features not built yet are stated as such (job editing, self-service deletion, email change, attachments) |
| 5 | Contact Support | `/contact` (new) | Form: name, email, account type, subject, 8 issue categories, message; client + server validation; honeypot, minimum fill time, 5/hour per IP limit; HTML-escaped email; `?category=` preselect; reference number; no attachments (no secure upload pipeline for support) |
| 6 | FAQ | `/faq` (new) | 28 questions in 10 categories, searchable, expandable, FAQPage structured data; all 13 required questions included |
| 7 | About | `/about` | Rewritten without statistics, testimonials, history, awards or the speculative roadmap |
| 8 | Pricing | `/pricing` (new) | Jobseeker 1 unit / Recruiter 2 units, 7-country fee tables, rules. Release branch: "Registration is currently free; fees coming soon". Payments branch: reads the `CountryFee` table (same source as checkout) |
| 9 | Header / footer | all pages | One footer for every visitor: Company (About, Contact, Help Center, Developer), Resources (FAQs, Help Articles, Support, Browse Jobs), Pricing (Jobseeker, Recruiter), Legal (Privacy, Terms, Cookies). Header: Pricing added. Mobile menu: Pricing fixed (pointed to a sign-in-only page), FAQ + Contact added; old `/help?section=…` links replaced |
| 10 | SEO | all updated pages | Unique titles and descriptions, canonical URLs, Open Graph tags, one `<h1>` per page, semantic sections/nav, FAQPage JSON-LD, sitemap and robots updated |

Reusable components: `ContentPage`, `LegalDocument`, `SearchableAccordion`, `PricingPlans`. Business/legal details: `src/lib/siteConfig.ts`. Fee policy: `src/lib/billing/feePolicy.ts`.

## Details that need your confirmation (shown as [placeholders] on the site)

- Operator legal name, registered address, registration number (if any)
- Governing law and jurisdiction
- Grievance Officer name and email (required for Indian intermediaries under the IT Rules, 2021)
- Database provider name; data storage regions and transfer safeguards; retention periods
- Policy choices I made that you should confirm: minimum age 18; liability cap = fees paid in the last 12 months; indemnification scope

Every legal page shows a "Pending legal review" banner until `legalReviewPending` is set to `false` in `src/lib/siteConfig.ts`. **Have a lawyer review the Privacy Policy and Terms before relying on them.**

## Commits (release branch, newest last)
- `677820d` security: remove published demo passwords from seed and public decks
- `6def469` security: limit failed sign-in attempts per email
- `4dcb57e` fix: stop showing fabricated match scores and placeholder resumes
- `0ec9264` fix: closed-job state and working save button on job details
- `8cad039` seo: favicon, share image, per-page titles, JobPosting data, live sitemap
- `cc0e2f5` security: block privilege escalation through self-registration
- `e3609a9` security: enforce company isolation for every non-admin role
- `42c2ff1` ui: fix small-screen header, blank company logos, and mobile sign-in order
- `436e912` fix: stop activating paid recruiter plans without payment
- `3ceded6` fix: remove invented company details and placeholder statistics
- `f2bce07` fix: isolate demo accounts and replace stock-photo avatars
- `03a444d` fix: jobs page distinguishes load errors from 'no jobs yet'
- `b70e301` security: require a valid reset link to change a password
- `6476bc2` fix: make account settings actually change things
- `c1a3d03` fix: remove sign-in buttons for providers that are not configured
- `e1fd7eb` fix: deliver support requests to the team instead of discarding them
- `6a586cc` feat: update legal pages, help center, FAQs and pricing
