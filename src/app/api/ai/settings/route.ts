import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAiSettings, managedAiConfig, managedDailyLimit, usedToday } from "@/lib/ai/config";
import { isEncryptionConfigured } from "@/lib/ai/secrets";
import { isGmailConfigured } from "@/lib/gmail";
import { jsonError, noStore, requireUser } from "@/lib/ai/http";

export const dynamic = "force-dynamic";

const PROVIDERS = ["ANTHROPIC", "OPENAI", "GEMINI"] as const;

/** The signed-in user's AI settings. API keys and tokens are never returned, only a short hint. */
export async function GET(request: Request) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;

  const [settings, connections, gmail, usage] = await Promise.all([
    getAiSettings(user.id),
    prisma.aiConnection.findMany({
      where: { userId: user.id },
      select: { provider: true, keyHint: true, model: true, status: true, lastError: true, lastValidatedAt: true },
    }),
    prisma.gmailConnection.findUnique({ where: { userId: user.id }, select: { email: true, status: true, lastError: true, updatedAt: true } }),
    prisma.aiUsage.groupBy({
      by: ["mode", "provider"],
      where: { userId: user.id, createdAt: { gte: new Date(Date.now() - 30 * 86400_000) } },
      _count: { _all: true },
      _sum: { inputTokens: true, outputTokens: true },
    }),
  ]);

  const managed = managedAiConfig();
  const managedLimits = managed ? await managedDailyLimit(managed.provider) : null;

  return NextResponse.json(
    {
      success: true,
      settings: {
        mode: settings.mode,
        personalProvider: settings.personalProvider,
        storeHistory: settings.storeHistory,
        retentionDays: settings.retentionDays,
      },
      connections,
      managed: {
        available: !!managed && !!managedLimits?.enabled,
        provider: managed?.provider || null,
        model: managed?.model || null,
        dailyLimit: managedLimits?.limit ?? null,
        usedToday: await usedToday(user.id, "NEXTHIRE"),
      },
      gmail: { configured: isGmailConfigured(), connection: gmail },
      usageLast30Days: usage.map((u) => ({
        mode: u.mode,
        provider: u.provider,
        requests: u._count._all,
        inputTokens: u._sum.inputTokens || 0,
        outputTokens: u._sum.outputTokens || 0,
      })),
      canSaveKeys: isEncryptionConfigured(),
    },
    { headers: noStore }
  );
}

export async function PUT(request: Request) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  const body = await request.json().catch(() => ({}));
  const current = await getAiSettings(user.id);

  const mode = body.mode === "PERSONAL" || body.mode === "NEXTHIRE" ? body.mode : current.mode;
  const personalProvider =
    body.personalProvider === null ? null : PROVIDERS.includes(body.personalProvider) ? body.personalProvider : current.personalProvider;
  const storeHistory = typeof body.storeHistory === "boolean" ? body.storeHistory : current.storeHistory;
  const retentionDays = [7, 30, 90, 365].includes(Number(body.retentionDays)) ? Number(body.retentionDays) : current.retentionDays;

  if (mode === "PERSONAL") {
    if (!personalProvider) return jsonError("Choose which of your AI providers to use.", 400);
    const conn = await prisma.aiConnection.findUnique({ where: { userId_provider: { userId: user.id, provider: personalProvider } } });
    if (!conn || conn.status !== "ACTIVE" || !conn.model) {
      return jsonError("Connect that provider with a working API key and choose a model first.", 400);
    }
  }

  const saved = await prisma.aiSettings.upsert({
    where: { userId: user.id },
    create: { userId: user.id, mode, personalProvider, storeHistory, retentionDays },
    update: { mode, personalProvider, storeHistory, retentionDays },
  });
  if (!storeHistory) await prisma.aiConversation.deleteMany({ where: { userId: user.id } });
  return NextResponse.json({ success: true, settings: saved }, { headers: noStore });
}
