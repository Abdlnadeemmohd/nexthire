# NextHire UI & Click Audit: All Three Logins

**Date:** 1 December 2026
**Branch:** `feature/ai-copilots` (everything on the live site plus the new AI pages)
**Logins tested:** Job seeker, Recruiter, Owner (with two-step verification), all demo accounts.

## How it was tested

- **Where:** a production build of the branch running locally against a full copy of the database schema with demo data. The live site (www.nexthire.cloud) can't be reached from my test environment, and I don't type passwords into live websites, so the live site itself was not clicked through.
- **What was checked:** every page each role can open, in Chromium at **desktop (1440px)** and **phone (390px)** sizes. On each page the audit recorded:
  - page crashes and React errors
  - failed server requests
  - broken links and images
  - every piece of text smaller than 12px
  - content cut off at the screen edge
  - tap targets smaller than 24px on phones
- **Clicks:** every button, tab, menu and accordion on every page was clicked on a freshly loaded page, and the audit recorded whether it worked, errored, navigated or did nothing. Buttons that change data irreversibly, sign out, pay, send or submit were skipped on purpose.
- **Fonts:** fonts loaded from Google can't be downloaded in the test environment, so text appears in the fallback font in the screenshots. Font **sizes** are unaffected.

## Results at a glance

| | Job seeker | Recruiter | Owner |
|---|---|---|---|
| Page views (desktop + phone) | 42 | 74 | 52 |
| Clicks tested | 177 | 245 | 175 |
| Links checked | 24 | 55 | 29 |
| **Before:** pages with a React error | 42 of 42 | all (same cause) | 52 of 52 |
| **After:** pages with a React error | **0** | **0** | **0** |
| **Before:** pages with 9–10px text | 26 | (run interrupted) | 32 |
| **After:** pages with 9–10px text | **0** | **0** | **0** |
| Broken links (after) | 0 | 0 | 0 |
| Clicks that errored (after) | 0 | 0* | 0 |

\* The only recruiter click "errors" are the browser logging the 404 from the new "is there a resume?" check, which now shows a friendly message (see fix 8).

Total: **597 clicks** and **168 page views** across the three logins. The 51 API security checks from the copilot work were re-run after these fixes and all pass.

## What was wrong and what I fixed

| # | Problem | Who saw it | Fix |
|---|---|---|---|
| 1 | **React hydration error on every page when signed in.** The server drew the page signed-out, the browser drew it signed-in, so React threw the page away and redrew it (flicker, slower load). | Everyone signed in | Sign-in state is now read after the page loads, so both first renders match. Protected pages still wait for it. |
| 2 | **Phone layout wider than the screen and silently cut off.** For example, the dashboard's Interviews and Available Jobs cards and "View All Jobs". | All roles, 27 pages | Added the missing `min-w-0` to the shared page wrapper. ([before/after](screenshots/before-after-mobile-dashboard-layout.jpg)) |
| 3 | **Text too small:** 545 places used 9–11px text. | Everywhere | Every size raised one step: 9–10px → 11px (badges and tiny labels), 11px → 12px (normal small text). ([before/after](screenshots/before-after-jobseeker-mobile-dashboard.jpg), [admin](screenshots/before-after-owner-mobile-admin.jpg)) |
| 4 | **Dashboard always showed 0 interviews and 0 offers.** It counted statuses that don't exist (`INTERVIEW`, `OFFER`…). | Job seeker | Counts now use the real statuses (Interview scheduled / rounds / final decision, Offer extended, Submitted / Under review). |
| 5 | **"Give feedback" notification opened a 404 page.** It linked to `/applications/<id>`. | Job seeker | Link corrected. Old notifications and emails now redirect to the feedback page. |
| 6 | **Market Intelligence linked to `/recruiter/radar`, which doesn't exist (404).** | Recruiter | Links point to Talent Radar. Old links redirect. |
| 7 | **Market Intelligence tabs ran off the edge at 1440px.** | Recruiter | The tab bar scrolls when it doesn't fit. |
| 8 | **"Download Resume" with no resume opened a new tab showing raw JSON.** | Job seeker and recruiter | Checks first and shows "Resume unavailable…" instead. |
| 9 | **Owner's profile picture on a phone opened "403 Forbidden".** | Owner | Now opens Settings. |
| 10 | **Browse Jobs and Companies were empty for demo accounts.** Demo jobs were hidden from everyone, including the demo users, so there was nothing to apply to. | Demo job seeker and recruiter | Demo accounts now see demo listings; real users and visitors still see only real ones. ([screenshot](screenshots/jobseeker-jobs-after-fix.jpg)) |
| 11 | **Tiny tap targets:** the Resume Studio skill "×" buttons and the Privacy/Terms contents links. | Phones | Made larger. |

Every fix was re-checked automatically: no React errors, the feedback link, radar link, resume message and owner avatar all pass, and Market Intelligence has no cut-off content. The unit tests (32) and API checks (51) still pass.

## Findings that need your decision (not changed)

1. **Trial searches are used up just by opening Candidate Search.** Each page visit, and the AI Outreach page loading, counts as one of the 5 free searches. A recruiter can lose the whole trial without typing a search, and then a full-screen pop-up blocks the page. Making the first view free would also let trial users browse every candidate without limit, which is a business decision. **Suggested:** count only searches that use a keyword or filter.
2. **The trial pop-up promotes plans "from ₹10/month" and "View Subscription Plans".** Paid plans are currently disabled until real checkout exists, so this sends recruiters to plans they can't buy. **Suggested:** change the wording until checkout is live.
3. **Remaining 11px text** is limited to small uppercase labels and badges, such as "ACTIVE PORTAL", "⌘K", "TRIAL" and "Verified". This is a common design convention. Say the word if you want everything at 12px or more.
4. **On phones, the "Demo account" badge and the copilot button float over the bottom of some pages**, covering the copilot's small footnote and, until you scroll, the last button. They only appear for demo accounts and for the copilot respectively.

## Expected behaviour (not bugs)

- **Job seeker pages redirect to 403 for recruiters and owners** (`/dashboard`, `/applications`, `/profile`). That's correct. No menu links to them for those roles any more (fix 9 removed the last one).
- **The recruiter's "Recruiting Team" page says "Management access required".** It's only for recruiting managers and isn't in a plain recruiter's menu.
- **Clicks with "no visible change"** were all on tabs that were already selected.
- **Clicks that "asked for confirmation"** (for example, turning off an AI provider) correctly showed a confirmation, which the test cancelled.

## Screenshots

Every page for each login, at both sizes:
- **Job seeker:** [desktop](screenshots/jobseeker-desktop-all-pages.jpg), [phone](screenshots/jobseeker-mobile-all-pages.jpg)
- **Recruiter:** [desktop](screenshots/recruiter-desktop-all-pages.jpg), [phone](screenshots/recruiter-mobile-all-pages.jpg)
- **Owner:** [desktop](screenshots/owner-desktop-all-pages.jpg), [phone](screenshots/owner-mobile-all-pages.jpg)

Before/after comparisons:
- [phone dashboard layout](screenshots/before-after-mobile-dashboard-layout.jpg)
- [font sizes, phone dashboard](screenshots/before-after-jobseeker-mobile-dashboard.jpg)
- [applications](screenshots/before-after-jobseeker-desktop-applications.jpg)
- [owner admin (phone)](screenshots/before-after-owner-mobile-admin.jpg)
- [user directory](screenshots/before-after-owner-desktop-admin-users.jpg)

## Status

All fixes are on the `feature/ai-copilots` branch. They reach the live site when you approve that deploy (the go-live steps are in `reports/ai-copilot-implementation/implementation-report.md`).

**Fixes 1–11 apply to the live site's existing pages too, not just the new AI pages**, so the live site currently has these issues.
