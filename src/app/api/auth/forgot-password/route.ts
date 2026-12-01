import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendEmail, generateEmailTemplate } from "@/lib/email";
import { createPasswordResetToken } from "@/lib/auth/passwordReset";

export const dynamic = "force-dynamic";

const GENERIC_MESSAGE = "If an account exists with this email, a password reset link has been sent.";

export async function POST(request: Request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = typeof body?.email === "string" ? body.email.toLowerCase().trim() : "";

    if (!email) {
      return NextResponse.json({ success: false, error: "Email address is required" }, { status: 400 });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    // Accounts that sign in with Google/Firebase only have no password to reset.
    if (user && user.passwordHash) {
      const token = createPasswordResetToken(user);
      const origin = process.env.NEXT_PUBLIC_APP_URL || new URL(request.url).origin;
      const link = `${origin}/reset-password?token=${encodeURIComponent(token)}`;
      const result = await sendEmail({
        to: user.email,
        subject: "Reset your NextHire password",
        html: generateEmailTemplate(
          "Reset your password",
          "We received a request to reset your NextHire password. This link works once and expires in 1 hour. If you didn't ask for this, you can ignore this email.",
          "Reset password",
          link
        ),
      });
      if (!result.success) {
        console.error("[forgot-password] Reset email not sent:", result.error);
      }
    }

    // Same response whether or not the account exists, to prevent email enumeration.
    return NextResponse.json({ success: true, message: GENERIC_MESSAGE });
  } catch (err: any) {
    console.error("[POST /api/auth/forgot-password Error]:", err);
    return NextResponse.json({ success: false, error: "Failed to process password reset request" }, { status: 500 });
  }
}
