# AI Copilots: Implementation Report

**Branch:** `feature/ai-copilots`, built from the live `main`.
**Date:** 1 December 2026.
**Status:** built and tested locally. **Not deployed.** Deploying needs a database migration, environment variables and your approval (see "Go-live steps").

## What was built

| Area | What it does |
|---|---|
| Three role copilots | **Career Copilot** (job seekers), **Recruiter Copilot** and **Owner Copilot**. Each has its own instructions, suggested prompts and a tool set that the server re-checks on every call. They are available as a full workspace (`/copilot`) and through the floating button, which replaces the old canned-response drawer. `/recruiter/copilot` now redirects to `/copilot`. |
| Two AI modes | **NextHire AI** (your key, set in server env, with a per-user daily limit) or **My own AI account** (the user's own Anthropic, OpenAI or Gemini API key). If a personal key fails, the user sees an error. The copilot **never switches to NextHire AI silently**. |
| Provider connection | The user pastes an API key created in the provider's own console. NextHire verifies it against the provider's model-list endpoint, stores it encrypted (AES-256-GCM) and only ever shows the last 4 characters. The model is chosen from the list the provider returns, so no model names are invented. No provider passwords are requested and no consumer logins are automated (none of these providers offers third-party OAuth for model access). |
| Gmail | Google OAuth with PKCE and a sealed state cookie. Scopes are `gmail.readonly` (search/read) and `gmail.send`. The refresh token is stored encrypted. Disconnecting revokes access at Google. |
| Email approval | The AI can only **save a draft**. Sending happens only through `POST /api/ai/drafts/:id/send` with `confirm: true`. In the UI the user presses "Send from Gmail…", reviews recipient and subject, then presses "Yes, send it". No model tool can send. The send claims the draft atomically (no double sends), validates headers (no injection) and is audited. |
| Role tools (read-only plus drafts) | **Job seeker:** own profile, own applications, open-job search, job details. **Recruiter:** own company's jobs, applicants (professional details only, no contact data), application detail, pipeline stats. **Owner:** platform overview (real vs demo split), activity trend, revenue records (with the note that no real revenue is collected yet), security overview, system health, support summary, AI usage. **All roles:** `draft_email`, plus Gmail search/read when connected. |
| Prompt-injection defence | Tool output is wrapped as `<tool_result untrusted="true">`. The system rules tell the model to treat it as data. Authorization is enforced in code, not by the prompt. Tools have no write or send capability, outputs are size-capped and there is a 5-round tool limit. |
| History | Conversations are per user and per role, with list, search and delete (one or all). Retention is 7/30/90/365 days, and saving can be turned off (existing history is then deleted). |
| Usage and cost | Every request is logged (mode, provider, model, tokens, success/error). Cost estimates apply only to NextHire-paid usage, and only if you set the price env vars, so no prices are invented. |
| Limits | Daily per-user NextHire AI limit (default 50; owner can change it per provider), a burst limit of 15 requests per minute per user, and a 4,000-character message cap. |
| Audit | `AI_TOOL_EXECUTED` (tool name and argument names only), `EMAIL_SENT_WITH_APPROVAL`, `AI_PROVIDER_CONNECTED/DISCONNECTED`, `GMAIL_CONNECTED/DISCONNECTED`, `AI_PLATFORM_SETTING_UPDATED`, `MFA_ENABLED/VERIFIED/FAILED`. |
| AI Settings page | `/settings/ai`: mode, provider keys, model, test connection, disconnect, Gmail, privacy and retention, 30-day usage. |
| Owner AI admin | `/admin/ai`: provider on/off and daily limits (confirmation dialog plus server-side `confirm: true`, audited), usage and estimated cost, heaviest users. Keys are never shown. |
| Owner two-step verification | Every `PLATFORM_ADMIN` session must pass a TOTP code before **any** protected API works. This is enforced centrally in `getAuthenticatedUser` and fails closed. The `/mfa` page handles enrolment and verification, with 5 wrong codes per 15 minutes allowed. |
| Demo accounts | `scripts/provision-demo-accounts.ts`: dry run by default; resets the three demo accounts, creates sample data and issues the owner's MFA key (see the demo-account report). |

## Bug found and fixed along the way

`getAuthenticatedUser(request)` read the raw cookie header without the URL-decoding that Next's `cookies()` applies. Browser sessions therefore never matched on routes that pass the request. This was **already breaking `/api/admin/users` and `/api/notifications/preferences` in production**, and it would have broken the new Gmail and MFA routes. It is fixed in one place, with regression tests that fail on the old code.

## Files

- **New:**
  - `src/lib/ai/{providers,config,tools,copilot,secrets,http}.ts`
  - `src/lib/gmail.ts`, `src/lib/auth/totp.ts`
  - `src/app/api/ai/**`, `src/app/api/gmail/**`, `src/app/api/admin/ai`, `src/app/api/auth/mfa`
  - `src/app/{copilot,settings/ai,admin/ai,mfa}`
  - `src/components/ai/{CopilotChat,DraftCard,AiPageShell}.tsx`
  - `scripts/provision-demo-accounts.ts`
  - `tests/{security-primitives,ai-copilot}.test.ts`
  - `prisma/migrations/20261201_ai_copilots/migration.sql`
- **Changed (surgical):**
  - `prisma/schema.prisma` (new models appended only)
  - `src/lib/auth/session.ts` (MFA gate + cookie decode)
  - `src/lib/auth.ts` (`mfaPending` field)
  - `src/app/api/auth/{login,me}/route.ts`
  - `src/context/AuthContext.tsx` (redirect to `/mfa`)
  - `src/components/ui/AICopilotDrawer.tsx`
  - `src/components/layout/SidebarNav.tsx`
  - `src/app/recruiter/copilot/page.tsx`
- **Left untouched:** the old rule-based `/api/recruiter/copilot/*` routes, which are still used by the recruiter Executive widget, and the unused `AICopilotModal.tsx`.

## Go-live steps (need you)

1. **Run the migration** on the production database (additive only; safe to run twice):
   `psql "$DATABASE_URL" -f prisma/migrations/20261201_ai_copilots/migration.sql`
2. **Set Vercel environment variables.** Never put these in code or Git:

   | Variable | Purpose |
   |---|---|
   | `SECRETS_ENCRYPTION_KEY` | **Required.** 32 random bytes, base64 (`openssl rand -base64 32`). Encrypts API keys, Gmail tokens and MFA secrets. Keep a backup: losing it makes stored keys unreadable. |
   | `NEXTHIRE_AI_PROVIDER`, `NEXTHIRE_AI_API_KEY`, `NEXTHIRE_AI_MODEL` | NextHire-managed AI (`ANTHROPIC`, `OPENAI` or `GEMINI`, your key, and a model ID from that provider's list). |
   | `NEXTHIRE_AI_DAILY_LIMIT` | Optional, default 50. |
   | `NEXTHIRE_AI_PRICE_INPUT_PER_MTOK`, `NEXTHIRE_AI_PRICE_OUTPUT_PER_MTOK` | Optional. USD per million tokens, from your provider's price page, for cost estimates. |
   | `GOOGLE_OAUTH_CLIENT_ID`, `GOOGLE_OAUTH_CLIENT_SECRET` | Gmail (see below). |
   | `NEXT_PUBLIC_APP_URL` | `https://www.nexthire.cloud` (also builds the Gmail redirect URI). |

3. **Google Cloud setup for Gmail:**
   1. Create an OAuth client of type "Web application".
   2. Set the authorised redirect URI to `https://www.nexthire.cloud/api/gmail/callback`.
   3. Enable the Gmail API.
   4. On the OAuth consent screen, add the scopes `gmail.readonly` and `gmail.send`.
   5. Because `gmail.readonly` is a **restricted** scope, public use needs Google verification and a security assessment. Until then the app works in "Testing" mode for up to 100 test users that you add by email.
4. **Reset the demo accounts** (see the demo-account report), then add the printed owner key to your authenticator app.
5. **Approve the deploy.** Merge `feature/ai-copilots` into `main`, and Vercel deploys.

**Order matters:** run the migration and set `SECRETS_ENCRYPTION_KEY` **before** deploying. Once deployed, every owner/admin session needs two-step verification. If an admin has never enrolled, they enrol at `/mfa` on first sign-in. The script enrols the demo owner in advance.
