/** AI copilot security tests with mocked database and provider HTTP. Run with: npm test */
import { test, beforeEach } from "node:test";
import assert from "node:assert/strict";
import { randomBytes } from "crypto";

process.env.SECRETS_ENCRYPTION_KEY = randomBytes(32).toString("base64");

// ---- Fake database (installed before any module imports @/lib/prisma) ----
const db: any = {};
const audit: any[] = [];
const fake: any = new Proxy(
  {},
  {
    get: (_t, model: string) => {
      if (model === "$queryRaw") return async () => [{ 1: 1 }];
      if (model === "$transaction") return async (ops: any[]) => Promise.all(ops);
      db[model] ??= {};
      return new Proxy(db[model], {
        get: (target, fn: string) =>
          target[fn] ??
          (async (args: any) => {
            if (model === "auditEvent" && fn === "create") audit.push(args.data);
            if (fn === "findMany" || fn === "groupBy") return [];
            if (fn === "count") return 0;
            if (fn === "create" || fn === "upsert") return { id: `${model}-new`, ...(args?.data || args?.create) };
            return null;
          }),
      });
    },
  }
);
(globalThis as any).prisma = fake;

const { runTool, toolsFor, copilotKindFor } = require("../src/lib/ai/tools") as typeof import("../src/lib/ai/tools");
const { buildRawMessage, validateOutgoing } = require("../src/lib/gmail") as typeof import("../src/lib/gmail");
const { chat, listModels, ProviderError } = require("../src/lib/ai/providers") as typeof import("../src/lib/ai/providers");
const { resolveCredential, AiUnavailableError } = require("../src/lib/ai/config") as typeof import("../src/lib/ai/config");
const { isSameOrigin } = require("../src/lib/ai/http") as typeof import("../src/lib/ai/http");
const { encryptSecret } = require("../src/lib/ai/secrets") as typeof import("../src/lib/ai/secrets");

const recruiter: any = { id: "rec-1", role: "RECRUITER", companyId: "company-A", name: "R" };
const seeker: any = { id: "seek-1", role: "JOB_SEEKER", name: "S" };
const owner: any = { id: "own-1", role: "PLATFORM_ADMIN", name: "O" };
const ctx = (user: any) => ({ user, conversationId: "c1", gmailConnected: false });

beforeEach(() => {
  for (const k of Object.keys(db)) delete db[k];
  audit.length = 0;
});

// ---------------- Role tools ----------------

test("each role gets only its own tools; gmail tools only when connected", () => {
  const names = (k: any, g = false) => toolsFor(k, g).map((t) => t.name);
  assert.ok(names("jobseeker").includes("get_my_applications"));
  assert.ok(!names("jobseeker").includes("platform_overview"));
  assert.ok(!names("jobseeker").includes("list_job_applications"));
  assert.ok(!names("recruiter").includes("platform_overview"));
  assert.ok(!names("owner").includes("get_my_applications"));
  assert.ok(!names("owner").includes("gmail_search"));
  assert.ok(names("owner", true).includes("gmail_search"));
  assert.equal(copilotKindFor("RECRUITER_MANAGER"), "recruiter");
  assert.equal(copilotKindFor("UNKNOWN"), null);
});

test("no tool can send email or change data other than saving a draft", () => {
  const all = [...toolsFor("jobseeker", true), ...toolsFor("recruiter", true), ...toolsFor("owner", true)].map((t) => t.name);
  assert.ok(!all.some((n) => /send|delete|update|suspend|approve|reject|pay/i.test(n)), all.join(","));
});

test("a job seeker cannot call an owner tool even if the model asks for it", async () => {
  const out = JSON.parse(await runTool(ctx(seeker), "platform_overview", {}));
  assert.match(out.error, /not available/);
});

test("a recruiter cannot read another company's application", async () => {
  db.application = {
    findUnique: async () => ({ id: "app-9", job: { companyId: "company-B", title: "X" }, applicant: {}, events: [] }),
  };
  const out = JSON.parse(await runTool(ctx(recruiter), "get_application", { application_id: "app-9" }));
  assert.match(out.error, /not found for your company/);
});

test("a recruiter cannot list applicants for another company's job", async () => {
  db.job = { findUnique: async () => ({ companyId: "company-B", title: "X", skills: "" }) };
  const out = JSON.parse(await runTool(ctx(recruiter), "list_job_applications", { job_id: "job-9" }));
  assert.match(out.error, /not found for your company/);
});

test("recruiter application view excludes contact details", async () => {
  db.application = {
    findUnique: async (args: any) => {
      assert.deepEqual(Object.keys(args.include.applicant.select).sort(), ["bio", "headline", "name", "profile"]);
      return { id: "a1", status: "APPLIED", job: { companyId: "company-A", title: "Dev", requirements: "[]" }, applicant: { name: "C", profile: null }, events: [] };
    },
  };
  const out = JSON.parse(await runTool(ctx(recruiter), "get_application", { application_id: "a1" }));
  assert.equal(out.candidate.name, "C");
  assert.equal(out.candidate.email, undefined);
});

test("job seeker application list is scoped to the signed-in user", async () => {
  let where: any;
  db.application = { findMany: async (args: any) => ((where = args.where), []) };
  await runTool(ctx(seeker), "get_my_applications", { applicant_id: "someone-else" });
  assert.deepEqual(where, { applicantId: "seek-1" });
});

test("draft_email only creates a DRAFT and every tool call is audited", async () => {
  let created: any;
  db.emailDraft = { create: async (args: any) => ((created = args.data), { id: "d1", ...args.data }) };
  const out = JSON.parse(await runTool(ctx(seeker), "draft_email", { to: "a@b.co", subject: "Hi", body: "Hello" }));
  assert.equal(out.status, "DRAFT");
  assert.equal(created.createdBy, "AI");
  assert.equal(created.status, undefined); // defaults to DRAFT in the database
  assert.equal(audit.at(-1)?.action, "AI_TOOL_EXECUTED");
  assert.equal(audit.at(-1)?.actorId, "seek-1");
});

// ---------------- Email safety ----------------

test("outgoing email rejects header injection and bad recipients", () => {
  assert.ok(validateOutgoing("a@b.co\r\nBcc: x@y.z", "Hi", "x"));
  assert.ok(validateOutgoing("a@b.co, c@d.co", "Hi", "x"));
  assert.ok(validateOutgoing("a@b.co", "Hi\r\nBcc: x@y.z", "x"));
  assert.ok(validateOutgoing("a@b.co", "Hi", "  "));
  assert.equal(validateOutgoing("a@b.co", "Interview follow-up", "Thanks"), null);
});

test("raw message is well formed and encodes non-ASCII subjects", () => {
  const raw = Buffer.from(buildRawMessage("me@x.co", "you@y.co", "Café ☕", "Line1\nLine2"), "base64url").toString();
  assert.match(raw, /^From: me@x.co\r\nTo: you@y.co\r\nSubject: =\?UTF-8\?B\?/);
  const body = raw.split("\r\n\r\n")[1];
  assert.equal(Buffer.from(body, "base64").toString(), "Line1\r\nLine2");
});

// ---------------- Provider adapters (mocked HTTP) ----------------

function mockFetch(handler: (url: string, init: any) => { status?: number; body: any }) {
  const calls: any[] = [];
  (globalThis as any).fetch = async (url: string, init: any) => {
    calls.push({ url, init, body: init?.body ? JSON.parse(init.body) : undefined });
    const r = handler(url, init);
    return new Response(JSON.stringify(r.body), { status: r.status || 200 });
  };
  return calls;
}
const tools = [{ name: "get_job", description: "d", parameters: { type: "object" as const, properties: { job_id: { type: "string" } } } }];
const turns: any[] = [
  { role: "user", text: "hi" },
  { role: "assistant", text: "", toolCalls: [{ id: "t1", name: "get_job", args: { job_id: "j" } }] },
  { role: "tool", results: [{ id: "t1", name: "get_job", content: "{}" }] },
];

test("Anthropic adapter: request format and tool-call parsing", async () => {
  const calls = mockFetch(() => ({ body: { content: [{ type: "text", text: "ok" }, { type: "tool_use", id: "x", name: "get_job", input: { job_id: "1" } }], usage: { input_tokens: 5, output_tokens: 7 } } }));
  const r = await chat({ provider: "ANTHROPIC", apiKey: "k", model: "m", system: "S", turns, tools });
  assert.equal(calls[0].url, "https://api.anthropic.com/v1/messages");
  assert.equal(calls[0].init.headers["x-api-key"], "k");
  assert.equal(calls[0].body.system, "S");
  assert.equal(calls[0].body.messages[2].content[0].type, "tool_result");
  assert.deepEqual(r, { text: "ok", toolCalls: [{ id: "x", name: "get_job", args: { job_id: "1" } }], inputTokens: 5, outputTokens: 7 });
});

test("OpenAI adapter: request format and tool-call parsing", async () => {
  const calls = mockFetch(() => ({ body: { choices: [{ message: { content: null, tool_calls: [{ id: "c", function: { name: "get_job", arguments: '{"job_id":"2"}' } }] } }], usage: { prompt_tokens: 3, completion_tokens: 4 } } }));
  const r = await chat({ provider: "OPENAI", apiKey: "k", model: "m", system: "S", turns, tools });
  assert.equal(calls[0].init.headers.Authorization, "Bearer k");
  assert.equal(calls[0].body.messages[0].role, "system");
  assert.equal(calls[0].body.messages[3].role, "tool");
  assert.deepEqual(r.toolCalls, [{ id: "c", name: "get_job", args: { job_id: "2" } }]);
  assert.equal(r.inputTokens, 3);
});

test("Gemini adapter: request format, schema types and parsing", async () => {
  const calls = mockFetch(() => ({ body: { candidates: [{ content: { parts: [{ functionCall: { name: "get_job", args: { job_id: "3" } } }] } }], usageMetadata: { promptTokenCount: 1, candidatesTokenCount: 2 } } }));
  const r = await chat({ provider: "GEMINI", apiKey: "k", model: "gemini-x", system: "S", turns, tools });
  assert.match(calls[0].url, /models\/gemini-x:generateContent$/);
  assert.equal(calls[0].init.headers["x-goog-api-key"], "k");
  assert.equal(calls[0].body.tools[0].functionDeclarations[0].parameters.type, "OBJECT");
  assert.equal(calls[0].body.contents[1].role, "model");
  assert.equal(r.toolCalls[0].args.job_id, "3");
});

test("invalid keys and rate limits map to clear errors", async () => {
  mockFetch(() => ({ status: 401, body: { error: { message: "invalid x-api-key" } } }));
  await assert.rejects(listModels("ANTHROPIC", "bad"), (e: any) => e instanceof ProviderError && e.code === "INVALID_KEY");
  mockFetch(() => ({ status: 429, body: { error: { message: "quota" } } }));
  await assert.rejects(listModels("OPENAI", "k"), (e: any) => e.code === "RATE_LIMITED");
});

// ---------------- Mode resolution ----------------

test("personal mode with a broken key never falls back to NextHire AI", async () => {
  process.env.NEXTHIRE_AI_PROVIDER = "ANTHROPIC";
  process.env.NEXTHIRE_AI_API_KEY = "managed-key";
  process.env.NEXTHIRE_AI_MODEL = "m";
  db.aiSettings = { findUnique: async () => ({ mode: "PERSONAL", personalProvider: "OPENAI", storeHistory: true, retentionDays: 90 }) };
  db.aiConnection = { findUnique: async () => ({ provider: "OPENAI", status: "INVALID", model: "gpt", encryptedKey: encryptSecret("k") }) };
  await assert.rejects(resolveCredential("u-personal"), (e: any) => e instanceof AiUnavailableError && e.code === "NO_PERSONAL_KEY");
});

test("personal mode uses the user's decrypted key", async () => {
  db.aiSettings = { findUnique: async () => ({ mode: "PERSONAL", personalProvider: "OPENAI" }) };
  db.aiConnection = { findUnique: async () => ({ provider: "OPENAI", status: "ACTIVE", model: "gpt-x", encryptedKey: encryptSecret("sk-user") }) };
  const c = await resolveCredential("u-personal-2");
  assert.deepEqual(c, { mode: "PERSONAL", provider: "OPENAI", apiKey: "sk-user", model: "gpt-x" });
});

test("NextHire AI enforces the daily limit and the provider switch", async () => {
  db.aiPlatformSetting = { findUnique: async () => ({ enabled: true, dailyUserLimit: 3 }) };
  db.aiUsage = { count: async () => 3 };
  await assert.rejects(resolveCredential("u-quota"), (e: any) => e.code === "QUOTA");
  db.aiPlatformSetting = { findUnique: async () => ({ enabled: false, dailyUserLimit: 3 }) };
  await assert.rejects(resolveCredential("u-off"), (e: any) => e.code === "DISABLED");
});

test("burst limit stops rapid-fire requests", async () => {
  db.aiUsage = { count: async () => 0 };
  for (let i = 0; i < 15; i++) await resolveCredential("u-burst");
  await assert.rejects(resolveCredential("u-burst"), (e: any) => e.code === "RATE_LIMITED");
});

// ---------------- CSRF guard ----------------

test("state-changing requests from another site are rejected", () => {
  const req = (origin: string | null, method = "POST") =>
    new Request("https://www.nexthire.cloud/api/ai/chat", { method, headers: origin ? { origin, host: "www.nexthire.cloud" } : { host: "www.nexthire.cloud" } });
  assert.equal(isSameOrigin(req("https://www.nexthire.cloud")), true);
  assert.equal(isSameOrigin(req("https://evil.example")), false);
  assert.equal(isSameOrigin(req(null)), false);
  assert.equal(isSameOrigin(req(null, "GET")), true);
});

// ---------------- Session cookie parsing (regression) ----------------

test("a browser-style (double-encoded) session cookie authenticates via the Request header path", async () => {
  const { getAuthenticatedUser, hashToken, formatSessionCookie, SESSION_COOKIE_NAME } = require("../src/lib/auth/session") as typeof import("../src/lib/auth/session");
  const token = "tok-123";
  db.session = {
    findUnique: async (args: any) =>
      args.where.tokenHash === hashToken(token)
        ? { id: "s1", isRevoked: false, expiresAt: new Date(Date.now() + 60_000), user: { id: "u1", email: "u@x.co", name: "U", role: "JOB_SEEKER", isTester: false } }
        : null,
    update: async () => ({}),
  };
  // Next.js encodes the already-encoded value again when setting the cookie.
  const headerValue = encodeURIComponent(formatSessionCookie({ token, userId: "u1", email: "u@x.co", role: "JOB_SEEKER" } as any));
  const req = new Request("http://localhost/api/x", { headers: { cookie: `${SESSION_COOKIE_NAME}=${headerValue}` } });
  const user = await getAuthenticatedUser(req);
  assert.equal(user?.id, "u1");
});

test("an admin session without MFA verification is refused unless explicitly allowed", async () => {
  const { getAuthenticatedUser, hashToken } = require("../src/lib/auth/session") as typeof import("../src/lib/auth/session");
  db.session = {
    findUnique: async () => ({ id: "s2", isRevoked: false, expiresAt: new Date(Date.now() + 60_000), user: { id: "a1", email: "a@x.co", name: "A", role: "PLATFORM_ADMIN", isTester: false } }),
    update: async () => ({}),
  };
  db.mfaVerifiedSession = { findUnique: async () => null };
  assert.equal(await getAuthenticatedUser("admin-token"), null);
  const pending = await getAuthenticatedUser("admin-token", { allowMfaPending: true });
  assert.equal(pending?.mfaPending, true);
  db.mfaVerifiedSession = { findUnique: async (a: any) => (a.where.tokenHash === hashToken("admin-token") ? { userId: "a1" } : null) };
  const verified = await getAuthenticatedUser("admin-token");
  assert.equal(verified?.id, "a1");
  assert.equal(verified?.mfaPending, undefined);
});
