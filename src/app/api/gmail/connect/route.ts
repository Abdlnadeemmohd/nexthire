import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import { GMAIL_STATE_COOKIE, isGmailConfigured, startGmailAuth } from "@/lib/gmail";
import { isEncryptionConfigured } from "@/lib/ai/secrets";

export const dynamic = "force-dynamic";

/** Starts Google's consent screen. The user signs in on Google's own page; NextHire never sees their password. */
export async function GET(request: Request) {
  const back = (status: string) => NextResponse.redirect(new URL(`/settings/ai?gmail=${status}`, request.url));
  const user = await getAuthenticatedUser(request);
  if (!user) return NextResponse.redirect(new URL("/login?redirect=/settings/ai", request.url));
  if (user.isTester) return back("demo");
  if (!isGmailConfigured() || !isEncryptionConfigured()) return back("not_configured");

  const { url, cookieValue } = startGmailAuth(user.id);
  const res = NextResponse.redirect(url);
  res.cookies.set(GMAIL_STATE_COOKIE, cookieValue, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/api/gmail",
    maxAge: 600,
  });
  return res;
}
