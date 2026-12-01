import { NextResponse } from "next/server";
import type { AiProvider } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { listModels } from "@/lib/ai/providers";
import { decryptSecret, encryptSecret, isEncryptionConfigured, secretHint } from "@/lib/ai/secrets";
import { logAuditEvent } from "@/lib/audit/auditLogger";
import { errorResponse, jsonError, noStore, requireUser } from "@/lib/ai/http";

export const dynamic = "force-dynamic";

const PROVIDERS: AiProvider[] = ["ANTHROPIC", "OPENAI", "GEMINI"];
const parseProvider = (v: unknown) => (PROVIDERS.includes(v as AiProvider) ? (v as AiProvider) : null);

/** Lists the models available to the user's stored key for one provider. */
export async function GET(request: Request) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  const provider = parseProvider(new URL(request.url).searchParams.get("provider"));
  if (!provider) return jsonError("Unknown provider.", 400);
  const conn = await prisma.aiConnection.findUnique({ where: { userId_provider: { userId: user.id, provider } } });
  if (!conn) return jsonError("That provider isn't connected.", 404);
  try {
    const models = await listModels(provider, decryptSecret(conn.encryptedKey));
    return NextResponse.json({ success: true, models }, { headers: noStore });
  } catch (err) {
    return errorResponse(err);
  }
}

/** Saves (or replaces) the user's own API key after checking it with the provider. */
export async function POST(request: Request) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  if (user.isTester) return jsonError("Demo accounts are shared, so personal API keys can't be saved on them.", 403, "DEMO_ACCOUNT");
  if (!isEncryptionConfigured()) return jsonError("Saving API keys isn't enabled on this server yet.", 503, "NOT_CONFIGURED");
  const body = await request.json().catch(() => ({}));
  const provider = parseProvider(body.provider);
  const apiKey = typeof body.apiKey === "string" ? body.apiKey.trim() : "";
  if (!provider) return jsonError("Choose a provider.", 400);
  if (apiKey.length < 20 || apiKey.length > 300 || /\s/.test(apiKey)) return jsonError("That doesn't look like an API key.", 400);

  let models: string[];
  try {
    models = await listModels(provider, apiKey);
  } catch (err) {
    return errorResponse(err);
  }
  if (!models.length) return jsonError("The key works but no chat models are available to it.", 400);

  await prisma.aiConnection.upsert({
    where: { userId_provider: { userId: user.id, provider } },
    create: { userId: user.id, provider, encryptedKey: encryptSecret(apiKey), keyHint: secretHint(apiKey), status: "ACTIVE", lastValidatedAt: new Date() },
    update: { encryptedKey: encryptSecret(apiKey), keyHint: secretHint(apiKey), status: "ACTIVE", lastError: null, model: null, lastValidatedAt: new Date() },
  });
  await logAuditEvent(user.id, "AI_PROVIDER_CONNECTED", "AiConnection", provider).catch(() => {});
  return NextResponse.json({ success: true, models }, { headers: noStore });
}

/** Chooses the model to use with a connected provider (must be one the key can access). */
export async function PATCH(request: Request) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  const body = await request.json().catch(() => ({}));
  const provider = parseProvider(body.provider);
  const model = typeof body.model === "string" ? body.model.trim() : "";
  if (!provider || !model) return jsonError("Choose a provider and model.", 400);
  const conn = await prisma.aiConnection.findUnique({ where: { userId_provider: { userId: user.id, provider } } });
  if (!conn) return jsonError("That provider isn't connected.", 404);
  try {
    const models = await listModels(provider, decryptSecret(conn.encryptedKey));
    if (!models.includes(model)) return jsonError("That model isn't available to your key.", 400);
  } catch (err) {
    return errorResponse(err);
  }
  await prisma.aiConnection.update({ where: { id: conn.id }, data: { model, status: "ACTIVE", lastError: null, lastValidatedAt: new Date() } });
  return NextResponse.json({ success: true }, { headers: noStore });
}

/** Removes the user's stored key for a provider. Never switches them to NextHire AI automatically. */
export async function DELETE(request: Request) {
  const user = await requireUser(request);
  if (user instanceof NextResponse) return user;
  const provider = parseProvider(new URL(request.url).searchParams.get("provider"));
  if (!provider) return jsonError("Unknown provider.", 400);
  await prisma.aiConnection.deleteMany({ where: { userId: user.id, provider } });
  await prisma.aiSettings.updateMany({ where: { userId: user.id, personalProvider: provider }, data: { personalProvider: null } });
  await logAuditEvent(user.id, "AI_PROVIDER_DISCONNECTED", "AiConnection", provider).catch(() => {});
  return NextResponse.json({ success: true }, { headers: noStore });
}
