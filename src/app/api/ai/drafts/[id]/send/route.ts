import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { sendGmail, validateOutgoing } from "@/lib/gmail";
import { logAuditEvent } from "@/lib/audit/auditLogger";
import { errorResponse, jsonError, noStore, requireUser } from "@/lib/ai/http";

export const dynamic = "force-dynamic";

/**
 * Sends a draft from the user's own Gmail. This is the ONLY way email leaves NextHire through the
 * copilot: it requires the user's explicit confirmation in their own browser (confirm: true, with the
 * exact recipient, subject and body they reviewed). Model tools cannot call this endpoint.
 */
export async function POST(request: Request, { params }: { params: { id: string } }) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  if (user.isTester) return jsonError("Demo accounts can't send real email.", 403, "DEMO_ACCOUNT");

  const body = await request.json().catch(() => ({}));
  if (body.confirm !== true) return jsonError("Please confirm that you want to send this email.", 400, "CONFIRMATION_REQUIRED");
  const to = String(body.to || "").trim();
  const subject = String(body.subject || "").trim();
  const text = String(body.body || "");
  const invalid = validateOutgoing(to, subject, text);
  if (invalid) return jsonError(invalid, 400);

  // Claim the draft atomically so a double click can't send twice.
  const { count } = await prisma.emailDraft.updateMany({
    where: { id: params.id, userId: user.id, status: { in: ["DRAFT", "FAILED"] } },
    data: { status: "SENDING", to, subject, body: text, error: null },
  });
  if (!count) return jsonError("Draft not found or already sent.", 409);

  try {
    const gmailMessageId = await sendGmail(user.id, to, subject, text);
    await prisma.emailDraft.update({ where: { id: params.id }, data: { status: "SENT", gmailMessageId, sentAt: new Date() } });
    await logAuditEvent(user.id, "EMAIL_SENT_WITH_APPROVAL", "EmailDraft", params.id, { recipientDomain: to.split("@")[1] }).catch(() => {});
    return NextResponse.json({ success: true, status: "SENT" }, { headers: noStore });
  } catch (err) {
    await prisma.emailDraft.update({
      where: { id: params.id },
      data: { status: "FAILED", error: err instanceof Error ? err.message.slice(0, 500) : "Send failed" },
    });
    return errorResponse(err);
  }
}
