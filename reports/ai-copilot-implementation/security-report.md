# AI Copilots: Security Report

## Threats and controls

| Risk | Control | Verified by |
|---|---|---|
| AI reads another user's or company's data | Every tool scopes by the signed-in user or company in its own query. The model's arguments cannot widen that scope (for example, a job seeker passing `applicant_id` is ignored). | Unit: cross-company application/job, seeker scoping. E2E: recruiter → other company's application refused. |
| AI uses another role's tools | Tools are filtered by role when offered **and** re-checked when executed. | Unit and E2E: job seeker → owner tool refused even when the model requests it. |
| Prompt injection (job text, cover letters, emails) | Tool output is wrapped as untrusted, and system rules tell the model to ignore instructions inside it. More importantly, tools cannot send, write (except drafts), delete, pay or change roles, so an injected instruction has nothing dangerous to trigger. | Unit: no tool name matches send/delete/update/suspend/approve/reject/pay. |
| AI sends email by itself | Only `draft_email` exists as a tool. Sending needs a user request to the send endpoint with `confirm: true` plus a UI confirmation that shows sender, recipient and subject. Demo accounts can never send. | E2E: send without confirm refused; demo send refused; Gmail-not-connected refused; another user can't send someone else's draft. |
| Email header injection | Recipient must be a single address with no CR/LF; the subject must not contain CR/LF; the subject is RFC 2047-encoded. | Unit and E2E. |
| API keys or Gmail tokens leaked (including to the owner) | AES-256-GCM with a random IV and an auth tag; the key lives only in server env. APIs return only `…last4`. The owner admin API returns no secrets. Audit metadata stores tool names, not argument values. | E2E: DB has no plaintext key, settings never return the key, owner admin response has no key. Unit: tamper/wrong-key rejection. |
| Silent switch to paid NextHire AI | In PERSONAL mode, failures raise `NO_PERSONAL_KEY` or a provider error. No fallback code path exists. | Unit and E2E (NextHire usage count unchanged after a personal-key failure). |
| Owner privileges from a browser-supplied email | Role comes from the DB session only; owner sessions also need TOTP for the current session token. | E2E: owner APIs and existing admin APIs return 401 before MFA; a new session needs MFA again. |
| Owner MFA hijack by first sign-in | Enrolment is allowed only when not yet enrolled. The demo owner is enrolled by the operator script (key printed once to the operator). Reset is done by the script only. | E2E: re-enrolment returns 409. |
| TOTP brute force | 5 wrong codes per 15 minutes per account; ±30-second window; constant-time compare. | E2E plus unit (RFC 6238 vectors). |
| CSRF on state-changing AI endpoints | Same-origin check on all non-GET AI/Gmail/MFA/admin-AI requests, on top of SameSite=Lax cookies. | Unit and E2E (evil origin → 403). |
| OAuth code interception or forgery | PKCE (S256), 24-byte state in an encrypted 10-minute cookie scoped to `/api/gmail`, the same signed-in user must complete the flow, and both scopes are verified. | E2E: forged state rejected; the redirect carries PKCE and state. |
| Cost abuse | Per-user daily limit, 15/minute burst limit, 4,000-character messages, 5 tool rounds, capped tool output. Owner can switch a provider off. | Unit and E2E (quota enforced). |
| Fairness and privacy in recruiting | The recruiter tools never return contact details or demographic data. The prompt forbids using protected characteristics. | Unit (applicant select excludes email/phone). |
| Demo accounts shared publicly | Demo accounts cannot store personal keys, connect Gmail, send email or change AI platform settings. Demo jobs are hidden from real users. | E2E. |

## Known limits (honest list)

- **Live model calls were not tested.** This environment has no provider keys, and OpenAI and Google endpoints are blocked. The adapters were tested against mocked HTTP that follows each provider's documented request/response format. The full loop was tested with a mock Anthropic server. **First live check after go-live:** connect one key per provider in AI Settings and send one message.
- **Gmail was not tested against Google** (no OAuth client; Google endpoints blocked). Only the redirect, PKCE, state handling and the failure paths were tested.
- The burst limit, MFA attempt counter and Gmail access-token cache are in memory per server instance. On Vercel each instance counts separately, so they are best-effort; the daily quota is database-backed and exact.
- Prompt-injection resistance ultimately depends on the model. The design limits the damage (no dangerous tools) rather than relying on the model obeying.
- `gmail.readonly` needs Google verification and a security assessment before use beyond 100 test users.
- **Pre-existing issue, not changed:** a development-only login fallback in `/api/auth/login` (disabled when `NODE_ENV=production`) accepts hard-coded passwords and returns the user record including its password hash. It cannot run in production, but should be removed in a separate cleanup.
- **Recommendation:** rotate the shared demo password after demos. It is an initial credential; the script makes rotation a one-line rerun.
