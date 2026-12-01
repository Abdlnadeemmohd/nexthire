# AI Integration: Test Report

**What was tested and how:**
- **Unit tests** (`npm test`) with a mocked database and mocked provider HTTP.
- **End-to-end API tests** against a production build of this branch, running on a local PostgreSQL database with the full NextHire schema plus this migration. They use real sessions and cookies, real tool queries and real persistence. The **AI provider was a scripted mock** of the Anthropic API, so no real model produced any text in these tests.
- **Browser walkthrough** (Chromium, desktop 1440px and mobile 390px) of the same build.

## Not tested (blocked in this environment), with what to do

| Item | Why blocked | First check after go-live |
|---|---|---|
| Real replies from Anthropic, OpenAI, Gemini | No API keys here; OpenAI and Google endpoints are blocked from this environment | In AI Settings, connect a key for each provider, choose a model and send "Where do my applications stand?" |
| NextHire-managed AI with a real key | No key | Set the `NEXTHIRE_AI_*` variables and send one message per role |
| Gmail search, read and send against Google | No OAuth client; Google endpoints blocked | Connect a test Gmail (added as a test user), ask "find emails about interviews", then send one draft to yourself |
| The demo reset on staging and production | No database access | Run the script (see the demo-account report) |
| The migration on production | No database access | Run the migration SQL (it was tested: idempotent, columns match the Prisma schema exactly) |

## Migration check

- The full schema was built from Prisma's metadata, and the AI tables were dropped.
- `migration.sql` was applied **twice** with `ON_ERROR_STOP`: no errors either time.
- The resulting 72 columns are identical to Prisma's expected definition.

## Build and type-check

- `tsc --noEmit`: clean.
- `next build` of `feature/ai-copilots`: succeeds.

## Unit tests: 32 passed, 0 failed

- each role gets only its own tools; gmail tools only when connected
- no tool can send email or change data other than saving a draft
- a job seeker cannot call an owner tool even if the model asks for it
- a recruiter cannot read another company's application
- a recruiter cannot list applicants for another company's job
- recruiter application view excludes contact details
- job seeker application list is scoped to the signed-in user
- draft_email only creates a DRAFT and every tool call is audited
- outgoing email rejects header injection and bad recipients
- raw message is well formed and encodes non-ASCII subjects
- Anthropic adapter: request format and tool-call parsing
- OpenAI adapter: request format and tool-call parsing
- Gemini adapter: request format, schema types and parsing
- invalid keys and rate limits map to clear errors
- personal mode with a broken key never falls back to NextHire AI
- personal mode uses the user's decrypted key
- NextHire AI enforces the daily limit and the provider switch
- burst limit stops rapid-fire requests
- state-changing requests from another site are rejected
- a browser-style (double-encoded) session cookie authenticates via the Request header path
- an admin session without MFA verification is refused unless explicitly allowed
- a fresh link is valid for its user
- link expires after one hour
- link stops working once the password has changed (single use)
- link for one user cannot reset another user
- tampered or missing tokens are rejected
- secrets round-trip and use a fresh IV each time
- tampered ciphertext is rejected
- wrong key cannot decrypt
- hint reveals only the last 4 characters
- TOTP matches RFC 6238 test vectors
- TOTP verification accepts ±1 step, rejects others and bad input
## End-to-end API tests: 51 passed, 0 failed

Run: `/tmp/e2e-tools/api.sh` (test harness, not part of the repo).


**Job seeker (demo)**

| Result | Check |
|---|---|
| PASS | jobseeker login |
| PASS | settings: NextHire AI available, no key material |
| PASS | copilot calls get_my_applications and returns real DB data |
| PASS | conversation saved with both messages |
| PASS | usage recorded (NEXTHIRE, tokens, cost estimate) |
| PASS | tool call audited |
| PASS | job seeker cannot run an owner tool even when the model requests it |
| PASS | AI draft created as DRAFT, nothing sent |
| PASS | send without confirm is refused (demo) |
| PASS | demo account cannot send real email even with confirm |
| PASS | demo account cannot save a personal API key |
| PASS | demo account cannot connect Gmail |
| PASS | cross-site POST to chat is blocked |
| PASS | conversation search finds it |

**Recruiter (demo)**

| Result | Check |
|---|---|
| PASS | recruiter stats scoped to own company |
| PASS | recruiter cannot read another company's application |
| PASS | recruiter cannot open job seeker's conversation |
| PASS | recruiter cannot delete job seeker's conversation |
| PASS | recruiter cannot use owner AI admin |

**Owner (demo, MFA)**

| Result | Check |
|---|---|
| PASS | owner login flags MFA pending |
| PASS | owner APIs refused before MFA (admin AI) |
| PASS | owner APIs refused before MFA (existing admin users API) |
| PASS | copilot refused before MFA |
| PASS | wrong TOTP code rejected |
| PASS | re-enrolment blocked once MFA is set up |
| PASS | correct TOTP code accepted |
| PASS | owner admin AI available after MFA |
| PASS | owner AI admin shows no API keys |
| PASS | owner copilot reports platform data (real vs demo split) |
| PASS | demo owner cannot change AI platform settings |
| PASS | a NEW owner session needs MFA again |

**Real (non-demo) user: personal AI key, Gmail, send flow**

| Result | Check |
|---|---|
| PASS | real user login |
| PASS | invalid personal key rejected by provider check |
| PASS | valid personal key accepted; models listed from provider |
| PASS | key stored encrypted (no plaintext in DB) |
| PASS | settings never return the key |
| PASS | model not offered by the key is refused |
| PASS | choose model |
| PASS | switch to personal mode |
| PASS | chat uses the user's own provider/model |
| PASS | personal usage recorded without NextHire cost |
| PASS | removed personal key -> clear error, NO silent switch to NextHire AI |
| PASS | Gmail connect redirects to Google with PKCE + state, sets state cookie |
| PASS | Gmail callback with forged state rejected |
| PASS | send without explicit confirm is refused (real user) |
| PASS | send requires Gmail to be connected |
| PASS | header injection in recipient refused |
| PASS | another user cannot send carol's draft |

**Quota**

| Result | Check |
|---|---|
| PASS | daily NextHire AI limit enforced |

**Privacy**

| Result | Check |
|---|---|
| PASS | user can delete all own history |
| PASS | turning history off stops saving |

The first full run found the session-cookie decoding bug described in the implementation report. That bug is fixed, and all results above are from the final build.

## Screenshots (browser walkthrough, final build)

Reply text marked **[MOCK MODEL]** comes from the scripted mock provider. The data inside those replies came from the real local database through the real tools.

| Screenshot | What it shows |
|---|---|
| [01-jobseeker-copilot-start](screenshots/01-jobseeker-copilot-start.png) | Job seeker Career Copilot: role-specific suggested prompts, demo-account notice, active AI shown (NextHire AI with today's usage). |
| [02-jobseeker-copilot-tool-answer](screenshots/02-jobseeker-copilot-tool-answer.png) | The copilot called get_my_applications and the reply contains the user's real applications from the database. Reply text comes from the MOCK provider used in local testing (no live model key). |
| [03-jobseeker-draft-not-sent](screenshots/03-jobseeker-draft-not-sent.png) | AI-written email appears as a draft marked 'Not sent · needs your review'. Demo accounts can't send; real users need Gmail connected and a second confirmation. |
| [04-jobseeker-drawer](screenshots/04-jobseeker-drawer.png) | The floating copilot button now opens the real, role-aware copilot (replacing the old canned-response drawer). |
| [05-jobseeker-copilot-mobile](screenshots/05-jobseeker-copilot-mobile.png) | Copilot workspace on a 390px phone screen; history collapses into a 'Conversation history' section. |
| [06-recruiter-pipeline](screenshots/06-recruiter-pipeline.png) | Recruiter Copilot: /recruiter/copilot redirects to the shared workspace; recruitment_stats returns only the recruiter's own company data (MOCK provider text). |
| [07-recruiter-cross-company-blocked](screenshots/07-recruiter-cross-company-blocked.png) | Asking for another company's application: the tool refuses on the server ('Application not found for your company'). |
| [08-owner-mfa-required](screenshots/08-owner-mfa-required.png) | Owner sign-in is redirected to two-step verification; all admin APIs return 401 until a valid authenticator code is entered. |
| [09-owner-mfa-wrong-code](screenshots/09-owner-mfa-wrong-code.png) | Wrong code rejected (5 wrong codes lock verification for 15 minutes). |
| [10-owner-ai-admin](screenshots/10-owner-ai-admin.png) | Owner AI Administration after MFA: provider on/off and per-user daily limits (changes need confirmation and are audited), usage and estimated cost. No API keys are shown. |
| [11-owner-copilot-overview](screenshots/11-owner-copilot-overview.png) | Owner Copilot: platform_overview separates real users from demo accounts (MOCK provider text over real database results). |
| [12-ai-settings-top](screenshots/12-ai-settings-top.png) | AI Settings: choose NextHire AI or your own provider; connect Anthropic, OpenAI or Gemini with an API key (verified with the provider, stored encrypted, only last 4 characters shown). |
| [13-ai-settings-key-connected](screenshots/13-ai-settings-key-connected.png) | After connecting: status 'Connected', key shown only as '…ABCD', model picked from the provider's own model list (MOCK provider in local testing). |
| [14-ai-settings-gmail-privacy](screenshots/14-ai-settings-gmail-privacy.png) | Gmail section (connect via Google's own sign-in; read + send-with-approval) and privacy controls: history on/off, retention, delete all. |
| [15-ai-settings-mobile](screenshots/15-ai-settings-mobile.png) | AI Settings on a 390px phone screen. |
**Fixed after review:** long unbroken text overflowed message bubbles, and now wraps.

**Not fixed (pre-existing floating elements, cosmetic):**
- On phones, the existing "Demo account" badge covers the copilot's small footnote.
- The floating copilot button can sit over the last button on the AI Settings page until you scroll.
