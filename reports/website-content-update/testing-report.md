# Website content update — testing report

**Run:** 1 December 2026, 08:45–08:58 IST · **Build:** `release/content-security`, `next build` + `next start` · **Browser:** Chromium 158.0.8127.88 (Playwright) · **Node:** v22.23.5

Sandbox limits: no database engine (Prisma binaries blocked), Google Fonts blocked (icon font loaded from the `material-symbols` npm package; text fonts fall back), no email provider. Database-backed widgets therefore show their error/empty states.

## Summary

| Area | Result |
|---|---|
| Unit tests (`npm test`, password reset) | **5/5 pass** (`evidence/unit-tests.txt`) |
| Browser functional checks | **68/68 pass** (`evidence/functional-results.json`) |
| API security/validation checks | **9 pass, 2 blocked** (`evidence/api-checks.txt`) |
| Responsive: 12 pages × 9 widths (320–1920) | **No horizontal overflow** (`evidence/screenshot-log.json`) |
| Type-check / production build | **Pass** |
| Lint | **Not performed** — the project has no ESLint configuration |

## Browser functional checks (highlights)
- All 15 public pages return 200, each with a unique title, meta description, Open Graph title and exactly one `<h1>`; no broken local images.
- All 22 internal links found on those pages resolve (no 4xx/5xx).
- Footer has Company, Resources, Pricing and Legal links; header links to Pricing.
- FAQ: search "refund" narrows 28 → 1; accordion opens; no-results state links to support; category filter shows only the selected group; FAQPage structured data present.
- Help Center: `/help#reset-password` opens that article; "Related" link opens the related article; search "resume" finds articles.
- Pricing: 1-unit and 2-unit amounts for all 7 countries (₹, $, £, SAR, AED, CA$, A$); "Registration is currently free" notice; `#jobseekers` / `#recruiters` anchors.
- Legal: Privacy (13 sections), Terms (17), Cookies (3) render with contents and review notice; no GDPR/CCPA compliance claim; candidate-sharing section present.
- Contact: `?category=PAYMENT` preselects; empty submit shows 5 field errors; a valid submit with no inbox configured shows "temporarily unavailable" (HTTP 503) and **no fake success**.
- Console: no unexpected errors (76 expected sandbox errors ignored: database-backed APIs and blocked Google Fonts).

## API checks
| Check | Result |
|---|---|
| Old takeover request (email + new password, no token) | **PASS** — HTTP 400 |
| Reset with short password | **PASS** — 400 |
| Change password while signed out | **PASS** — 401 |
| Register as PLATFORM_ADMIN | **PASS** — 400 |
| Support: honeypot filled / submitted instantly / invalid category | **PASS** — 400 each |
| Support: inbox not configured | **PASS** — 503, nothing claimed |
| Support: inbox set, email provider not configured | **PASS** — 502, nothing claimed |
| Reset with forged token | **BLOCKED** — 500 in sandbox because the user lookup needs a database (signature rejection covered by unit tests) |
| Forgot password, unknown email | **BLOCKED** — 500 in sandbox (needs database); expected generic 200 in production |

## Not tested (needs a database, email provider or production)
- Sending a real support email and receiving it in the inbox.
- Full password-reset round trip (request email → open link → set password → sign in).
- Change password and notification preferences with a signed-in user.
- Logged-in navigation menus (jobseeker, recruiter, admin) on mobile and desktop.
- Production site after deployment (see deployment report).

## Screenshots
`screenshots/mobile/*-375.png`, `screenshots/tablet/*-768.png`, `screenshots/desktop/*-1440.png` (full page) for: home, about, pricing, help, faq, contact, privacy, terms, cookies, login, forgot-password, reset-password.
