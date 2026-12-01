import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, noStore, requireUser } from "@/lib/ai/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request, { params }: { params: { id: string } }) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  const conversation = await prisma.aiConversation.findFirst({
    where: { id: params.id, userId: user.id },
    include: { messages: { orderBy: { createdAt: "asc" }, select: { id: true, role: true, content: true, createdAt: true } } },
  });
  if (!conversation) return jsonError("Conversation not found.", 404);
  return NextResponse.json({ success: true, conversation }, { headers: noStore });
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  const { count } = await prisma.aiConversation.deleteMany({ where: { id: params.id, userId: user.id } });
  if (!count) return jsonError("Conversation not found.", 404);
  return NextResponse.json({ success: true }, { headers: noStore });
}
