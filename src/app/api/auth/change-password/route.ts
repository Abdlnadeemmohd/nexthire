import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedUser, hashToken, SESSION_COOKIE_NAME } from "@/lib/auth/session";
import { hashPassword, verifyPassword } from "@/lib/auth/password";

export const dynamic = "force-dynamic";

/** Changes the signed-in user's password after checking the current one; signs out other devices. */
export async function POST(request: Request) {
  const authUser = await getAuthenticatedUser();
  if (!authUser) {
    return NextResponse.json({ success: false, error: "Please sign in again." }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const currentPassword = typeof body?.currentPassword === "string" ? body.currentPassword : "";
  const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";
  if (newPassword.length < 8) {
    return NextResponse.json({ success: false, error: "Use at least 8 characters for your new password." }, { status: 400 });
  }

  const user = await prisma.user.findUnique({ where: { id: authUser.id }, select: { id: true, passwordHash: true } });
  if (!user?.passwordHash) {
    return NextResponse.json({ success: false, error: "This account signs in with Google, so it has no NextHire password to change." }, { status: 400 });
  }
  if (!verifyPassword(currentPassword, user.passwordHash)) {
    return NextResponse.json({ success: false, error: "Your current password is incorrect." }, { status: 400 });
  }

  // Keep this device signed in; revoke every other session.
  let currentTokenHash = "";
  try {
    const raw = cookies().get(SESSION_COOKIE_NAME)?.value || "";
    const parsed = JSON.parse(decodeURIComponent(raw));
    currentTokenHash = parsed?.token ? hashToken(parsed.token) : "";
  } catch {}

  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { passwordHash: hashPassword(newPassword) } }),
    prisma.session.updateMany({
      where: { userId: user.id, isRevoked: false, NOT: { tokenHash: currentTokenHash } },
      data: { isRevoked: true },
    }),
  ]);

  return NextResponse.json({ success: true, message: "Password updated. Other devices have been signed out." });
}
