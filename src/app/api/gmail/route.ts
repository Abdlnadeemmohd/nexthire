import { NextResponse } from "next/server";
import { disconnectGmail } from "@/lib/gmail";
import { logAuditEvent } from "@/lib/audit/auditLogger";
import { errorResponse, noStore, requireUser } from "@/lib/ai/http";

export const dynamic = "force-dynamic";

/** Disconnects Gmail: revokes NextHire's access at Google and deletes the stored token. */
export async function DELETE(request: Request) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  try {
    await disconnectGmail(user.id);
    await logAuditEvent(user.id, "GMAIL_DISCONNECTED", "GmailConnection", user.id).catch(() => {});
    return NextResponse.json({ success: true }, { headers: noStore });
  } catch (err) {
    return errorResponse(err);
  }
}
