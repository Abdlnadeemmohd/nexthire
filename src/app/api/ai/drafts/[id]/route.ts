import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, noStore, requireUser } from "@/lib/ai/http";

export const dynamic = "force-dynamic";

/** Edits a draft that hasn't been sent. */
export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  const body = await request.json().catch(() => ({}));
  const { count } = await prisma.emailDraft.updateMany({
    where: { id: params.id, userId: user.id, status: { in: ["DRAFT", "FAILED"] } },
    data: {
      ...(typeof body.to === "string" ? { to: body.to.slice(0, 320) } : {}),
      ...(typeof body.subject === "string" ? { subject: body.subject.slice(0, 200) } : {}),
      ...(typeof body.body === "string" ? { body: body.body.slice(0, 50_000) } : {}),
    },
  });
  if (!count) return jsonError("Draft not found or already sent.", 404);
  return NextResponse.json({ success: true }, { headers: noStore });
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  const { count } = await prisma.emailDraft.deleteMany({ where: { id: params.id, userId: user.id, status: { not: "SENDING" } } });
  if (!count) return jsonError("Draft not found.", 404);
  return NextResponse.json({ success: true }, { headers: noStore });
}
