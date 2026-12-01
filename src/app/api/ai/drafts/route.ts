import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { jsonError, noStore, requireUser } from "@/lib/ai/http";

export const dynamic = "force-dynamic";

/** The signed-in user's own email drafts (written by them or by their copilot). */
export async function GET(request: Request) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  const ids = new URL(request.url).searchParams.get("ids")?.split(",").filter(Boolean).slice(0, 20);
  const drafts = await prisma.emailDraft.findMany({
    where: { userId: user.id, ...(ids?.length ? { id: { in: ids } } : {}) },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return NextResponse.json({ success: true, drafts }, { headers: noStore });
}

export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  const body = await request.json().catch(() => ({}));
  const draft = await prisma.emailDraft.create({
    data: {
      userId: user.id,
      to: String(body.to || "").slice(0, 320),
      subject: String(body.subject || "").slice(0, 200),
      body: String(body.body || "").slice(0, 50_000),
      createdBy: "USER",
    },
  });
  if (!draft) return jsonError("Could not save the draft.", 500);
  return NextResponse.json({ success: true, draft }, { headers: noStore });
}
