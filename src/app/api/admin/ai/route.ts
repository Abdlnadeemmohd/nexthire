import { NextResponse } from "next/server";
import type { AiProvider } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { managedAiConfig, managedPricing } from "@/lib/ai/config";
import { logAuditEvent } from "@/lib/audit/auditLogger";
import { jsonError, noStore, requireUser } from "@/lib/ai/http";

export const dynamic = "force-dynamic";

const PROVIDERS: AiProvider[] = ["ANTHROPIC", "OPENAI", "GEMINI"];

/** Owner view of NextHire AI: configuration (never secrets), limits and usage. */
export async function GET(request: Request) {
  const user = await requireUser(request, { roles: ["PLATFORM_ADMIN"] });
  if (user instanceof NextResponse) return user;
  const since = new Date(Date.now() - 30 * 86400_000);
  const [settings, usage, topUsers, personalConnections] = await Promise.all([
    prisma.aiPlatformSetting.findMany(),
    prisma.aiUsage.groupBy({
      by: ["mode", "provider"],
      where: { createdAt: { gte: since } },
      _count: { _all: true },
      _sum: { inputTokens: true, outputTokens: true, estimatedCostMicros: true },
    }),
    prisma.aiUsage.groupBy({
      by: ["userId"],
      where: { createdAt: { gte: since }, mode: "NEXTHIRE" },
      _count: { _all: true },
      orderBy: { _count: { userId: "desc" } },
      take: 10,
    }),
    prisma.aiConnection.groupBy({ by: ["provider"], _count: { _all: true } }),
  ]);
  const users = await prisma.user.findMany({ where: { id: { in: topUsers.map((t) => t.userId) } }, select: { id: true, email: true, role: true, isTester: true } });
  const managed = managedAiConfig();
  const envLimit = Number(process.env.NEXTHIRE_AI_DAILY_LIMIT);

  return NextResponse.json(
    {
      success: true,
      managed: { configured: !!managed, provider: managed?.provider || null, model: managed?.model || null, pricingConfigured: !!managedPricing() },
      providers: PROVIDERS.map((p) => {
        const s = settings.find((x) => x.provider === p);
        return { provider: p, enabled: s ? s.enabled : true, dailyUserLimit: s?.dailyUserLimit ?? (envLimit > 0 ? envLimit : 50) };
      }),
      usageLast30Days: usage.map((u) => ({
        mode: u.mode,
        provider: u.provider,
        requests: u._count._all,
        inputTokens: u._sum.inputTokens || 0,
        outputTokens: u._sum.outputTokens || 0,
        estimatedCostUsd: u.mode === "NEXTHIRE" && u._sum.estimatedCostMicros != null ? u._sum.estimatedCostMicros / 1e6 : null,
      })),
      topManagedUsers: topUsers.map((t) => ({ ...users.find((u) => u.id === t.userId), requests: t._count._all })),
      personalConnectionsByProvider: Object.fromEntries(personalConnections.map((c) => [c.provider, c._count._all])),
    },
    { headers: noStore }
  );
}

/** Turns NextHire AI on/off for a provider or changes the per-user daily limit. Requires confirmation. */
export async function PATCH(request: Request) {
  const user = await requireUser(request, { roles: ["PLATFORM_ADMIN"] });
  if (user instanceof NextResponse) return user;
  if (user.isTester) return jsonError("The demo owner account can't change platform settings.", 403, "DEMO_ACCOUNT");
  const body = await request.json().catch(() => ({}));
  if (body.confirm !== true) return jsonError("Please confirm this change.", 400, "CONFIRMATION_REQUIRED");
  const provider = PROVIDERS.includes(body.provider) ? (body.provider as AiProvider) : null;
  if (!provider) return jsonError("Unknown provider.", 400);
  const limit = Number(body.dailyUserLimit);
  const data = {
    ...(typeof body.enabled === "boolean" ? { enabled: body.enabled } : {}),
    ...(Number.isInteger(limit) && limit >= 0 && limit <= 10_000 ? { dailyUserLimit: limit } : {}),
    updatedById: user.id,
  };
  const saved = await prisma.aiPlatformSetting.upsert({ where: { provider }, create: { provider, ...data }, update: data });
  await logAuditEvent(user.id, "AI_PLATFORM_SETTING_UPDATED", "AiPlatformSetting", provider, { enabled: saved.enabled, dailyUserLimit: saved.dailyUserLimit }).catch(() => {});
  return NextResponse.json({ success: true, setting: saved }, { headers: noStore });
}
