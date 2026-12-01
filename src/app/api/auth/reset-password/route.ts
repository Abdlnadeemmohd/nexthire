import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { hashPassword } from "@/lib/auth/password";
import { emitEvent } from "@/lib/events/eventEngine";
import { readPasswordResetToken, verifyPasswordResetToken } from "@/lib/auth/passwordReset";

export const dynamic = "force-dynamic";

const INVALID_LINK = "This reset link is invalid or has expired. Please request a new one.";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const token = typeof body?.token === "string" ? body.token : "";
    const newPassword = typeof body?.newPassword === "string" ? body.newPassword : "";

    if (!token) {
      return NextResponse.json({ success: false, error: INVALID_LINK }, { status: 400 });
    }
    if (newPassword.length < 8) {
      return NextResponse.json({ success: false, error: "Use at least 8 characters for your new password." }, { status: 400 });
    }

    const parsed = readPasswordResetToken(token);
    const user = parsed ? await prisma.user.findUnique({ where: { id: parsed.userId } }) : null;
    if (!user || !verifyPasswordResetToken(token, user)) {
      return NextResponse.json({ success: false, error: INVALID_LINK }, { status: 400 });
    }

    await prisma.$transaction([
      prisma.user.update({ where: { id: user.id }, data: { passwordHash: hashPassword(newPassword) } }),
      // Sign the account out everywhere after a reset.
      prisma.session.updateMany({ where: { userId: user.id, isRevoked: false }, data: { isRevoked: true } }),
    ]);

    await emitEvent({
      type: user.role === "JOB_SEEKER" ? "SEEKER_PASSWORD_CHANGED" : "RECRUITER_SECURITY_ALERT",
      recipientId: user.id,
      recipientEmail: user.email,
      metadata: {
        changedAt: new Date().toISOString(),
        ipAddress: request.headers.get("x-forwarded-for") || "Direct Client",
      },
    }).catch(() => {});

    return NextResponse.json({
      success: true,
      message: "Password updated. You can now sign in with your new password.",
    });
  } catch (err: any) {
    console.error("[POST /api/auth/reset-password Error]:", err);
    return NextResponse.json({ success: false, error: "Failed to reset account password." }, { status: 500 });
  }
}
