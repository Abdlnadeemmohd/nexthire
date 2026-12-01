import { NextResponse } from "next/server";
import { getAuthenticatedUser } from "@/lib/auth/session";
import type { AuthUser } from "@/lib/auth";
import { AiUnavailableError } from "@/lib/ai/config";
import { CopilotError } from "@/lib/ai/copilot";
import { GmailError } from "@/lib/gmail";
import { ProviderError } from "@/lib/ai/providers";

export const noStore = { "Cache-Control": "no-store" };

export function jsonError(error: string, status: number, code?: string) {
  return NextResponse.json({ success: false, error, ...(code ? { code } : {}) }, { status, headers: noStore });
}

/** Rejects cross-site state-changing requests (defence in depth on top of SameSite=Lax cookies). */
export function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return request.method === "GET";
  try {
    return new URL(origin).host === new URL(request.url).host || new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

export async function requireUser(
  request: Request,
  opts: { roles?: string[]; allowMfaPending?: boolean } = {}
): Promise<AuthUser | NextResponse> {
  if (request.method !== "GET" && !isSameOrigin(request)) return jsonError("Cross-site request blocked.", 403, "BAD_ORIGIN");
  const user = await getAuthenticatedUser(request, { allowMfaPending: opts.allowMfaPending });
  if (!user) return jsonError("Please sign in again.", 401, "UNAUTHENTICATED");
  if (opts.roles && !opts.roles.includes(user.role)) return jsonError("You don't have access to this.", 403, "FORBIDDEN");
  return user;
}

export function errorResponse(err: unknown) {
  if (err instanceof AiUnavailableError) return jsonError(err.message, err.code === "RATE_LIMITED" || err.code === "QUOTA" ? 429 : 503, err.code);
  if (err instanceof CopilotError) return jsonError(err.message, err.status, err.code);
  if (err instanceof GmailError) {
    const status = err.code === "INVALID_INPUT" ? 400 : err.code === "NOT_CONFIGURED" ? 503 : err.code === "GOOGLE_ERROR" ? 502 : 409;
    return jsonError(err.message, status, err.code);
  }
  if (err instanceof ProviderError) return jsonError(err.message, err.code === "INVALID_KEY" ? 400 : 502, err.code);
  console.error("[AI API]", err instanceof Error ? err.message : err);
  return jsonError("Something went wrong. Please try again.", 500, "INTERNAL");
}
