import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { noStore, requireUser } from "@/lib/ai/http";

export const dynamic = "force-dynamic";

/** Lists (and optionally searches) the signed-in user's own conversations for their current role. */
export async function GET(request: Request) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  const q = new URL(request.url).searchParams.get("q")?.trim().slice(0, 100);
  const conversations = await prisma.aiConversation.findMany({
    where: {
      userId: user.id,
      userRole: user.role,
      ...(q
        ? { OR: [{ title: { contains: q, mode: "insensitive" } }, { messages: { some: { content: { contains: q, mode: "insensitive" } } } }] }
        : {}),
    },
    orderBy: { updatedAt: "desc" },
    take: 50,
    select: { id: true, title: true, updatedAt: true },
  });
  return NextResponse.json({ success: true, conversations }, { headers: noStore });
}

/** Deletes all of the signed-in user's conversations. */
export async function DELETE(request: Request) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  const { count } = await prisma.aiConversation.deleteMany({ where: { userId: user.id } });
  return NextResponse.json({ success: true, deleted: count }, { headers: noStore });
}
