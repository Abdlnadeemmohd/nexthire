import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashToken, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { generateTotpSecret, otpauthUri, verifyTotp } from "@/lib/auth/totp";
import { decryptSecret, encryptSecret, isEncryptionConfigured } from "@/lib/ai/secrets";
import { logAuditEvent } from "@/lib/audit/auditLogger";
import { jsonError, noStore, requireUser } from "@/lib/ai/http";

export const dynamic = "force-dynamic";

function sessionTokenHash(request: Request): string | null {
  const raw = (request.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE_NAME}=([^;]*)`))?.[1];
  if (!raw) return null;
  // The cookie value is URL-encoded JSON, possibly encoded twice (once by us, once when set). Decode until it parses.
  let value = raw;
  for (let i = 0; i < 3; i++) {
    try {
      const parsed = JSON.parse(value);
      return parsed?.token ? hashToken(parsed.token) : null;
    } catch {}
    try {
      value = decodeURIComponent(value);
    } catch {
      break;
    }
  }
  return hashToken(raw);
}

// 5 wrong codes per 15 minutes per account (per server instance).
const failures = new Map<string, number[]>();
function tooManyFailures(userId: string) {
  const now = Date.now();
  const recent = (failures.get(userId) || []).filter((t) => now - t < 15 * 60_000);
  failures.set(userId, recent);
  return recent.length >= 5;
}

/** Two-step verification status for the signed-in owner/admin. */
export async function GET(request: Request) {
  const user = await requireUser(request, { roles: ["PLATFORM_ADMIN"], allowMfaPending: true });
  if (user instanceof NextResponse) return user;
  const mfa = await prisma.userMfa.findUnique({ where: { userId: user.id } });
  return NextResponse.json({ success: true, enrolled: !!mfa?.enabledAt, verified: !user.mfaPending }, { headers: noStore });
}

export async function POST(request: Request) {
  const user = await requireUser(request, { roles: ["PLATFORM_ADMIN"], allowMfaPending: true });
  if (user instanceof NextResponse) return user;
  if (!isEncryptionConfigured()) return jsonError("Two-step verification needs SECRETS_ENCRYPTION_KEY to be set on the server.", 503, "NOT_CONFIGURED");
  const body = await request.json().catch(() => ({}));
  const existing = await prisma.userMfa.findUnique({ where: { userId: user.id } });

  if (body.action === "enroll") {
    // First-time setup only. Resetting an enrolled authenticator is done by the operator script.
    if (existing?.enabledAt) return jsonError("Two-step verification is already set up for this account.", 409);
    const secret = generateTotpSecret();
    await prisma.userMfa.upsert({
      where: { userId: user.id },
      create: { userId: user.id, encryptedSecret: encryptSecret(secret) },
      update: { encryptedSecret: encryptSecret(secret), enabledAt: null },
    });
    return NextResponse.json({ success: true, secret, otpauthUri: otpauthUri(secret, user.email) }, { headers: noStore });
  }

  if (body.action === "verify") {
    if (!existing) return jsonError("Set up two-step verification first.", 400);
    if (tooManyFailures(user.id)) return jsonError("Too many wrong codes. Wait 15 minutes and try again.", 429);
    const code = String(body.code || "").replace(/\s/g, "");
    if (!verifyTotp(decryptSecret(existing.encryptedSecret), code)) {
      failures.get(user.id)!.push(Date.now());
      await logAuditEvent(user.id, "MFA_FAILED", "UserMfa", user.id).catch(() => {});
      return jsonError("That code isn't right. Check your authenticator app's time and try again.", 400);
    }
    const tokenHash = sessionTokenHash(request);
    if (!tokenHash) return jsonError("Please sign in again.", 401);
    await prisma.$transaction([
      ...(existing.enabledAt ? [] : [prisma.userMfa.update({ where: { userId: user.id }, data: { enabledAt: new Date() } })]),
      prisma.mfaVerifiedSession.deleteMany({ where: { userId: user.id, verifiedAt: { lt: new Date(Date.now() - 8 * 86400_000) } } }),
      prisma.mfaVerifiedSession.upsert({ where: { tokenHash }, create: { tokenHash, userId: user.id }, update: { userId: user.id, verifiedAt: new Date() } }),
    ]);
    failures.delete(user.id);
    await logAuditEvent(user.id, existing.enabledAt ? "MFA_VERIFIED" : "MFA_ENABLED", "UserMfa", user.id).catch(() => {});
    return NextResponse.json({ success: true }, { headers: noStore });
  }

  return jsonError("Unknown action.", 400);
}
