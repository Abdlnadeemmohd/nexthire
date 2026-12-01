import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { timingSafeEqual } from "crypto";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { completeGmailAuth, GMAIL_STATE_COOKIE, GmailError, readGmailState } from "@/lib/gmail";
import { logAuditEvent } from "@/lib/audit/auditLogger";

export const dynamic = "force-dynamic";

function sameString(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/** Google redirects here after consent. Verifies state + PKCE and that the same user is still signed in. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const back = (status: string) => {
    const res = NextResponse.redirect(new URL(`/settings/ai?gmail=${status}`, request.url));
    res.cookies.set(GMAIL_STATE_COOKIE, "", { path: "/api/gmail", maxAge: 0 });
    return res;
  };

  const saved = readGmailState(cookies().get(GMAIL_STATE_COOKIE)?.value);
  const state = url.searchParams.get("state") || "";
  const code = url.searchParams.get("code");
  if (url.searchParams.get("error")) return back("cancelled");
  if (!saved || !code || !sameString(state, saved.state)) return back("invalid_state");

  const user = await getAuthenticatedUser(request);
  if (!user || user.id !== saved.userId || user.isTester) return back("invalid_state");

  try {
    await completeGmailAuth(user.id, code, saved.verifier);
    await logAuditEvent(user.id, "GMAIL_CONNECTED", "GmailConnection", user.id).catch(() => {});
    return back("connected");
  } catch (err) {
    console.error("[Gmail callback]", err instanceof Error ? err.message : err);
    return back(err instanceof GmailError && err.code === "INVALID_INPUT" ? "missing_scopes" : "error");
  }
}
