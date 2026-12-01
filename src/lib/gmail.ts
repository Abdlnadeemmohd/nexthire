import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import { decryptSecret, encryptSecret } from "@/lib/ai/secrets";

/**
 * Gmail via Google OAuth 2.0 (authorization code + PKCE). Each user connects their own mailbox.
 * Scopes: gmail.readonly (search/read; a Google "restricted" scope) and gmail.send (send only after
 * the user confirms). Drafts are kept in NextHire, so no draft/compose scope is requested.
 * Env: GOOGLE_OAUTH_CLIENT_ID, GOOGLE_OAUTH_CLIENT_SECRET, NEXT_PUBLIC_APP_URL.
 */

export const GMAIL_SCOPES = [
  "openid",
  "email",
  "https://www.googleapis.com/auth/gmail.readonly",
  "https://www.googleapis.com/auth/gmail.send",
];

export const GMAIL_STATE_COOKIE = "nh_gmail_oauth";

export class GmailError extends Error {
  constructor(message: string, public code: "NOT_CONFIGURED" | "NOT_CONNECTED" | "REVOKED" | "GOOGLE_ERROR" | "INVALID_INPUT") {
    super(message);
    this.name = "GmailError";
  }
}

function oauthConfig() {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID;
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET;
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!clientId || !clientSecret || !appUrl) {
    throw new GmailError("Gmail is not configured on this server.", "NOT_CONFIGURED");
  }
  return { clientId, clientSecret, redirectUri: `${appUrl.replace(/\/$/, "")}/api/gmail/callback` };
}

export function isGmailConfigured(): boolean {
  try {
    oauthConfig();
    return true;
  } catch {
    return false;
  }
}

/** Builds the Google consent URL plus the sealed state cookie value (state, PKCE verifier, user id). */
export function startGmailAuth(userId: string): { url: string; cookieValue: string } {
  const { clientId, redirectUri } = oauthConfig();
  const state = randomBytes(24).toString("base64url");
  const verifier = randomBytes(48).toString("base64url");
  const challenge = createHash("sha256").update(verifier).digest("base64url");
  const params = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: GMAIL_SCOPES.join(" "),
    access_type: "offline",
    prompt: "consent",
    include_granted_scopes: "true",
    state,
    code_challenge: challenge,
    code_challenge_method: "S256",
  });
  const cookieValue = encryptSecret(JSON.stringify({ state, verifier, userId, issuedAt: Date.now() }));
  return { url: `https://accounts.google.com/o/oauth2/v2/auth?${params}`, cookieValue };
}

export function readGmailState(cookieValue: string | undefined): { state: string; verifier: string; userId: string; issuedAt: number } | null {
  if (!cookieValue) return null;
  try {
    const parsed = JSON.parse(decryptSecret(cookieValue));
    if (Date.now() - parsed.issuedAt > 10 * 60 * 1000) return null; // 10-minute window
    return parsed;
  } catch {
    return null;
  }
}

async function googleToken(body: Record<string, string>) {
  const res = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams(body),
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  return { ok: res.ok, data };
}

export async function completeGmailAuth(userId: string, code: string, verifier: string): Promise<string> {
  const { clientId, clientSecret, redirectUri } = oauthConfig();
  const { ok, data } = await googleToken({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
    code_verifier: verifier,
  });
  if (!ok || !data.access_token) throw new GmailError(`Google did not grant access (${data.error || "unknown error"}).`, "GOOGLE_ERROR");
  if (!data.refresh_token) throw new GmailError("Google did not return a refresh token. Please try connecting again.", "GOOGLE_ERROR");

  const granted = String(data.scope || "");
  if (!granted.includes("gmail.readonly") || !granted.includes("gmail.send")) {
    throw new GmailError("Both Gmail permissions (read and send) are needed. Please approve both on Google's screen.", "INVALID_INPUT");
  }

  const profile = await gmailFetch(data.access_token, "/profile");
  await prisma.gmailConnection.upsert({
    where: { userId },
    create: { userId, email: profile.emailAddress, encryptedRefreshToken: encryptSecret(data.refresh_token), scopes: granted },
    update: { email: profile.emailAddress, encryptedRefreshToken: encryptSecret(data.refresh_token), scopes: granted, status: "ACTIVE", lastError: null },
  });
  accessTokens.delete(userId);
  return profile.emailAddress;
}

// Short-lived access tokens cached per server instance.
const accessTokens = new Map<string, { token: string; expiresAt: number }>();

async function accessTokenFor(userId: string): Promise<string> {
  const cached = accessTokens.get(userId);
  if (cached && cached.expiresAt > Date.now() + 30_000) return cached.token;

  const conn = await prisma.gmailConnection.findUnique({ where: { userId } });
  if (!conn || conn.status !== "ACTIVE") throw new GmailError("Gmail is not connected.", "NOT_CONNECTED");
  const { clientId, clientSecret } = oauthConfig();
  const { ok, data } = await googleToken({
    client_id: clientId,
    client_secret: clientSecret,
    grant_type: "refresh_token",
    refresh_token: decryptSecret(conn.encryptedRefreshToken),
  });
  if (!ok) {
    if (data.error === "invalid_grant") {
      await prisma.gmailConnection.update({ where: { userId }, data: { status: "REVOKED", lastError: "Access was revoked or expired. Reconnect Gmail." } });
      accessTokens.delete(userId);
      throw new GmailError("Gmail access was revoked or has expired. Please reconnect Gmail.", "REVOKED");
    }
    throw new GmailError(`Google token refresh failed (${data.error || "unknown"}).`, "GOOGLE_ERROR");
  }
  accessTokens.set(userId, { token: data.access_token, expiresAt: Date.now() + (data.expires_in || 3600) * 1000 });
  return data.access_token;
}

async function gmailFetch(accessToken: string, path: string, init: RequestInit = {}) {
  const res = await fetch(`https://gmail.googleapis.com/gmail/v1/users/me${path}`, {
    ...init,
    headers: { Authorization: `Bearer ${accessToken}`, ...(init.headers || {}) },
    cache: "no-store",
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new GmailError(`Gmail request failed: ${data?.error?.message || res.status}`, "GOOGLE_ERROR");
  return data;
}

function header(headers: any[], name: string): string {
  return headers?.find((h: any) => h.name?.toLowerCase() === name.toLowerCase())?.value || "";
}

export interface GmailSummary {
  id: string;
  from: string;
  subject: string;
  date: string;
  snippet: string;
}

export async function searchGmail(userId: string, query: string, max = 10): Promise<GmailSummary[]> {
  const token = await accessTokenFor(userId);
  const list = await gmailFetch(token, `/messages?${new URLSearchParams({ q: query, maxResults: String(Math.min(max, 20)) })}`);
  const ids: string[] = (list.messages || []).map((m: any) => m.id);
  return Promise.all(
    ids.map(async (id) => {
      const m = await gmailFetch(token, `/messages/${id}?format=metadata&metadataHeaders=From&metadataHeaders=Subject&metadataHeaders=Date`);
      return { id, from: header(m.payload?.headers, "From"), subject: header(m.payload?.headers, "Subject"), date: header(m.payload?.headers, "Date"), snippet: m.snippet || "" };
    })
  );
}

function extractText(part: any): string {
  if (!part) return "";
  if (part.mimeType === "text/plain" && part.body?.data) return Buffer.from(part.body.data, "base64url").toString("utf8");
  for (const p of part.parts || []) {
    const text = extractText(p);
    if (text) return text;
  }
  if (part.mimeType === "text/html" && part.body?.data) {
    return Buffer.from(part.body.data, "base64url").toString("utf8").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  }
  return "";
}

export async function readGmail(userId: string, messageId: string): Promise<GmailSummary & { body: string }> {
  if (!/^[A-Za-z0-9_-]{6,64}$/.test(messageId)) throw new GmailError("Invalid message id.", "INVALID_INPUT");
  const token = await accessTokenFor(userId);
  const m = await gmailFetch(token, `/messages/${messageId}?format=full`);
  const h = m.payload?.headers || [];
  return {
    id: messageId,
    from: header(h, "From"),
    subject: header(h, "Subject"),
    date: header(h, "Date"),
    snippet: m.snippet || "",
    body: extractText(m.payload).slice(0, 20_000),
  };
}

const EMAIL_RE = /^[^\s@<>,;"]+@[^\s@<>,;"]+\.[^\s@<>,;"]+$/;

export function validateOutgoing(to: string, subject: string, body: string): string | null {
  if (!EMAIL_RE.test(to)) return "Enter one valid recipient email address.";
  if (/[\r\n]/.test(subject) || subject.trim().length === 0 || subject.length > 200) return "Enter a subject (one line, up to 200 characters).";
  if (body.trim().length === 0 || body.length > 50_000) return "The message is empty or too long.";
  return null;
}

/** Builds an RFC 2822 message. Header values are validated (no CR/LF) and the subject is RFC 2047-encoded. */
export function buildRawMessage(from: string, to: string, subject: string, body: string): string {
  const encodedSubject = /^[\x20-\x7e]*$/.test(subject) ? subject : `=?UTF-8?B?${Buffer.from(subject).toString("base64")}?=`;
  const mime = [
    `From: ${from}`,
    `To: ${to}`,
    `Subject: ${encodedSubject}`,
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    Buffer.from(body.replace(/\r?\n/g, "\r\n")).toString("base64"),
  ].join("\r\n");
  return Buffer.from(mime).toString("base64url");
}

/** Sends from the user's own mailbox. Callers must only invoke this after the user's explicit confirmation. */
export async function sendGmail(userId: string, to: string, subject: string, body: string): Promise<string> {
  const invalid = validateOutgoing(to, subject, body);
  if (invalid) throw new GmailError(invalid, "INVALID_INPUT");
  const conn = await prisma.gmailConnection.findUnique({ where: { userId } });
  if (!conn) throw new GmailError("Gmail is not connected.", "NOT_CONNECTED");
  const token = await accessTokenFor(userId);
  const sent = await gmailFetch(token, "/messages/send", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ raw: buildRawMessage(conn.email, to, subject, body) }),
  });
  return sent.id;
}

export async function disconnectGmail(userId: string): Promise<void> {
  const conn = await prisma.gmailConnection.findUnique({ where: { userId } });
  if (!conn) return;
  // Revoke at Google first (best effort), then delete our copy of the token.
  try {
    await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(decryptSecret(conn.encryptedRefreshToken))}`, { method: "POST" });
  } catch {}
  await prisma.gmailConnection.delete({ where: { userId } });
  accessTokens.delete(userId);
}
