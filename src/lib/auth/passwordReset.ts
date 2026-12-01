import { createHash, createHmac, timingSafeEqual } from "crypto";

/**
 * Stateless password-reset links (no database table needed).
 * The signature covers the user's id, an expiry time and their CURRENT password hash,
 * so a link stops working after one hour or as soon as the password changes (single use).
 */

const RESET_TTL_MS = 60 * 60 * 1000;

function secret(): string {
  // PASSWORD_RESET_SECRET is preferred; otherwise derive a server-only secret from DATABASE_URL.
  const configured = process.env.PASSWORD_RESET_SECRET;
  if (configured) return configured;
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) throw new Error("PASSWORD_RESET_SECRET (or DATABASE_URL) must be set");
  return createHash("sha256").update(`nexthire-password-reset:${dbUrl}`).digest("hex");
}

function sign(userId: string, expiresAt: number, passwordHash: string): string {
  return createHmac("sha256", secret()).update(`${userId}.${expiresAt}.${passwordHash}`).digest("base64url");
}

export function createPasswordResetToken(user: { id: string; passwordHash: string | null }, now = Date.now()): string {
  const expiresAt = now + RESET_TTL_MS;
  const payload = Buffer.from(`${user.id}.${expiresAt}`).toString("base64url");
  return `${payload}.${sign(user.id, expiresAt, user.passwordHash || "")}`;
}

/** Returns the user id the token was issued for, without checking the signature yet. */
export function readPasswordResetToken(token: string): { userId: string; expiresAt: number } | null {
  const [payload] = String(token || "").split(".");
  if (!payload) return null;
  const [userId, expires] = Buffer.from(payload, "base64url").toString("utf8").split(".");
  const expiresAt = Number(expires);
  return userId && Number.isFinite(expiresAt) ? { userId, expiresAt } : null;
}

export function verifyPasswordResetToken(
  token: string,
  user: { id: string; passwordHash: string | null },
  now = Date.now()
): boolean {
  const parsed = readPasswordResetToken(token);
  const signature = String(token || "").split(".")[1];
  if (!parsed || !signature || parsed.userId !== user.id || parsed.expiresAt < now) return false;
  const expected = Buffer.from(sign(user.id, parsed.expiresAt, user.passwordHash || ""));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
}
