import type { AiMode, AiProvider } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { decryptSecret } from "@/lib/ai/secrets";

/**
 * Which credentials a copilot request uses.
 * - NEXTHIRE mode: NextHire's own key from server env, subject to per-user daily quota.
 * - PERSONAL mode: the user's own encrypted key. Failures are reported; we never silently fall back
 *   to the NextHire-paid provider.
 *
 * Managed AI env: NEXTHIRE_AI_PROVIDER (ANTHROPIC | OPENAI | GEMINI), NEXTHIRE_AI_API_KEY, NEXTHIRE_AI_MODEL,
 * optional NEXTHIRE_AI_PRICE_INPUT_PER_MTOK / NEXTHIRE_AI_PRICE_OUTPUT_PER_MTOK (USD per million tokens) for
 * cost estimates, and NEXTHIRE_AI_DAILY_LIMIT (default 50 requests per user per day).
 */

const PROVIDERS: AiProvider[] = ["ANTHROPIC", "OPENAI", "GEMINI"];

export function managedAiConfig(): { provider: AiProvider; apiKey: string; model: string } | null {
  const provider = String(process.env.NEXTHIRE_AI_PROVIDER || "").toUpperCase() as AiProvider;
  const apiKey = process.env.NEXTHIRE_AI_API_KEY;
  const model = process.env.NEXTHIRE_AI_MODEL;
  if (!PROVIDERS.includes(provider) || !apiKey || !model) return null;
  return { provider, apiKey, model };
}

export function managedPricing(): { inputPerMTok: number; outputPerMTok: number } | null {
  const input = Number(process.env.NEXTHIRE_AI_PRICE_INPUT_PER_MTOK);
  const output = Number(process.env.NEXTHIRE_AI_PRICE_OUTPUT_PER_MTOK);
  return input > 0 && output > 0 ? { inputPerMTok: input, outputPerMTok: output } : null;
}

/** Estimated cost in micro-USD, only when the owner has configured prices (no invented rates). */
export function estimateCostMicros(mode: AiMode, inputTokens: number, outputTokens: number): number | null {
  if (mode !== "NEXTHIRE") return null;
  const p = managedPricing();
  if (!p) return null;
  return Math.round((inputTokens * p.inputPerMTok + outputTokens * p.outputPerMTok));
}

export async function getAiSettings(userId: string) {
  return (
    (await prisma.aiSettings.findUnique({ where: { userId } })) || {
      userId,
      mode: "NEXTHIRE" as AiMode,
      personalProvider: null as AiProvider | null,
      storeHistory: true,
      retentionDays: 90,
    }
  );
}

export async function managedDailyLimit(provider: AiProvider): Promise<{ enabled: boolean; limit: number }> {
  const setting = await prisma.aiPlatformSetting.findUnique({ where: { provider } });
  const envLimit = Number(process.env.NEXTHIRE_AI_DAILY_LIMIT);
  return {
    enabled: setting ? setting.enabled : true,
    limit: setting?.dailyUserLimit ?? (envLimit > 0 ? envLimit : 50),
  };
}

export async function usedToday(userId: string, mode: AiMode): Promise<number> {
  const start = new Date();
  start.setUTCHours(0, 0, 0, 0);
  return prisma.aiUsage.count({ where: { userId, mode, createdAt: { gte: start } } });
}

export class AiUnavailableError extends Error {
  constructor(message: string, public code: "NOT_CONFIGURED" | "DISABLED" | "QUOTA" | "NO_PERSONAL_KEY" | "RATE_LIMITED") {
    super(message);
    this.name = "AiUnavailableError";
  }
}

// Short-term burst limit: 15 requests per user per minute (per server instance).
const recent = new Map<string, number[]>();
function checkBurst(userId: string) {
  const now = Date.now();
  const hits = (recent.get(userId) || []).filter((t) => now - t < 60_000);
  if (hits.length >= 15) throw new AiUnavailableError("You're sending messages too quickly. Please wait a minute.", "RATE_LIMITED");
  hits.push(now);
  recent.set(userId, hits);
}

export async function resolveCredential(userId: string): Promise<{ mode: AiMode; provider: AiProvider; apiKey: string; model: string }> {
  checkBurst(userId);
  const settings = await getAiSettings(userId);

  if (settings.mode === "PERSONAL") {
    if (!settings.personalProvider) {
      throw new AiUnavailableError("You chose your own AI account but haven't selected a provider. Open AI Settings to connect one, or switch to NextHire AI.", "NO_PERSONAL_KEY");
    }
    const conn = await prisma.aiConnection.findUnique({ where: { userId_provider: { userId, provider: settings.personalProvider } } });
    if (!conn || conn.status !== "ACTIVE" || !conn.model) {
      throw new AiUnavailableError("Your personal AI connection isn't ready (missing, invalid or no model selected). Fix it in AI Settings, or switch to NextHire AI.", "NO_PERSONAL_KEY");
    }
    return { mode: "PERSONAL", provider: conn.provider, apiKey: decryptSecret(conn.encryptedKey), model: conn.model };
  }

  const managed = managedAiConfig();
  if (!managed) throw new AiUnavailableError("NextHire AI isn't configured yet. You can connect your own AI provider in AI Settings.", "NOT_CONFIGURED");
  const { enabled, limit } = await managedDailyLimit(managed.provider);
  if (!enabled) throw new AiUnavailableError("NextHire AI is temporarily turned off. You can connect your own AI provider in AI Settings.", "DISABLED");
  if ((await usedToday(userId, "NEXTHIRE")) >= limit) {
    throw new AiUnavailableError(`You've reached today's NextHire AI limit (${limit} requests). It resets at 00:00 UTC, or you can use your own AI provider.`, "QUOTA");
  }
  return { mode: "NEXTHIRE", ...managed };
}
