import { NextResponse } from "next/server";
import { runCopilot, applyRetention } from "@/lib/ai/copilot";
import { errorResponse, jsonError, noStore, requireUser } from "@/lib/ai/http";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/** Sends one message to the signed-in user's role copilot. */
export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  const body = await request.json().catch(() => null);
  if (!body || typeof body.message !== "string") return jsonError("Message is required.", 400);
  const conversationId = typeof body.conversationId === "string" && body.conversationId ? body.conversationId : undefined;
  try {
    const result = await runCopilot(user, body.message, conversationId);
    applyRetention(user.id).catch(() => {});
    return NextResponse.json({ success: true, ...result }, { headers: noStore });
  } catch (err) {
    return errorResponse(err);
  }
}
