import type { AiProvider } from "@prisma/client";

/**
 * Minimal clients for the three supported model APIs, using their official HTTP endpoints and
 * API-key authentication (none of them offers third-party OAuth for model access).
 * All three are normalised to one transcript format with tool calling.
 */

export interface ToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
}

export type Turn =
  | { role: "user"; text: string }
  | { role: "assistant"; text?: string; toolCalls?: ToolCall[] }
  | { role: "tool"; results: { id: string; name: string; content: string }[] };

export interface ToolSpec {
  name: string;
  description: string;
  parameters: { type: "object"; properties: Record<string, unknown>; required?: string[] };
}

export interface ModelReply {
  text: string;
  toolCalls: ToolCall[];
  inputTokens: number;
  outputTokens: number;
}

export class ProviderError extends Error {
  constructor(message: string, public code: "INVALID_KEY" | "RATE_LIMITED" | "PROVIDER_ERROR" | "NETWORK") {
    super(message);
    this.name = "ProviderError";
  }
}

export const PROVIDER_LABEL: Record<AiProvider, string> = {
  ANTHROPIC: "Anthropic Claude",
  OPENAI: "OpenAI",
  GEMINI: "Google Gemini",
};

const TIMEOUT_MS = 60_000;

async function call(url: string, init: RequestInit): Promise<any> {
  let res: Response;
  try {
    res = await fetch(url, { ...init, cache: "no-store", signal: AbortSignal.timeout(TIMEOUT_MS) });
  } catch (err: any) {
    throw new ProviderError(`Could not reach the AI provider (${err?.name || "network error"})`, "NETWORK");
  }
  const data = await res.json().catch(() => ({}));
  if (res.ok) return data;
  const detail = data?.error?.message || data?.error?.type || `HTTP ${res.status}`;
  if (res.status === 401 || res.status === 403) throw new ProviderError(`The API key was rejected: ${detail}`, "INVALID_KEY");
  if (res.status === 429) throw new ProviderError(`The provider's rate limit or quota was reached: ${detail}`, "RATE_LIMITED");
  throw new ProviderError(`The AI provider returned an error: ${detail}`, "PROVIDER_ERROR");
}

// ---------------------------------------------------------------------------
// Model lists (also used to validate a key)
// ---------------------------------------------------------------------------

export async function listModels(provider: AiProvider, apiKey: string): Promise<string[]> {
  if (provider === "ANTHROPIC") {
    const data = await call("https://api.anthropic.com/v1/models?limit=100", {
      headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01" },
    });
    return (data.data || []).map((m: any) => m.id);
  }
  if (provider === "OPENAI") {
    const data = await call("https://api.openai.com/v1/models", { headers: { Authorization: `Bearer ${apiKey}` } });
    return (data.data || []).map((m: any) => m.id).filter((id: string) => /^(gpt|o\d|chatgpt)/i.test(id)).sort();
  }
  const data = await call("https://generativelanguage.googleapis.com/v1beta/models?pageSize=200", {
    headers: { "x-goog-api-key": apiKey },
  });
  return (data.models || [])
    .filter((m: any) => (m.supportedGenerationMethods || []).includes("generateContent"))
    .map((m: any) => String(m.name).replace(/^models\//, ""));
}

// ---------------------------------------------------------------------------
// Chat with tools
// ---------------------------------------------------------------------------

export async function chat(params: {
  provider: AiProvider;
  apiKey: string;
  model: string;
  system: string;
  turns: Turn[];
  tools: ToolSpec[];
  maxTokens?: number;
}): Promise<ModelReply> {
  const { provider } = params;
  if (provider === "ANTHROPIC") return chatAnthropic(params);
  if (provider === "OPENAI") return chatOpenAI(params);
  return chatGemini(params);
}

async function chatAnthropic({ apiKey, model, system, turns, tools, maxTokens = 2048 }: Parameters<typeof chat>[0]): Promise<ModelReply> {
  const messages = turns.map((t) => {
    if (t.role === "user") return { role: "user", content: t.text };
    if (t.role === "assistant") {
      const content: any[] = [];
      if (t.text) content.push({ type: "text", text: t.text });
      for (const c of t.toolCalls || []) content.push({ type: "tool_use", id: c.id, name: c.name, input: c.args });
      return { role: "assistant", content };
    }
    return { role: "user", content: t.results.map((r) => ({ type: "tool_result", tool_use_id: r.id, content: r.content })) };
  });
  const data = await call("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: { "x-api-key": apiKey, "anthropic-version": "2023-06-01", "content-type": "application/json" },
    body: JSON.stringify({
      model,
      max_tokens: maxTokens,
      system,
      messages,
      tools: tools.map((t) => ({ name: t.name, description: t.description, input_schema: t.parameters })),
    }),
  });
  const blocks: any[] = data.content || [];
  return {
    text: blocks.filter((b) => b.type === "text").map((b) => b.text).join("\n").trim(),
    toolCalls: blocks.filter((b) => b.type === "tool_use").map((b) => ({ id: b.id, name: b.name, args: b.input || {} })),
    inputTokens: data.usage?.input_tokens || 0,
    outputTokens: data.usage?.output_tokens || 0,
  };
}

async function chatOpenAI({ apiKey, model, system, turns, tools, maxTokens = 2048 }: Parameters<typeof chat>[0]): Promise<ModelReply> {
  const messages: any[] = [{ role: "system", content: system }];
  for (const t of turns) {
    if (t.role === "user") messages.push({ role: "user", content: t.text });
    else if (t.role === "assistant")
      messages.push({
        role: "assistant",
        content: t.text || null,
        ...(t.toolCalls?.length
          ? { tool_calls: t.toolCalls.map((c) => ({ id: c.id, type: "function", function: { name: c.name, arguments: JSON.stringify(c.args) } })) }
          : {}),
      });
    else for (const r of t.results) messages.push({ role: "tool", tool_call_id: r.id, content: r.content });
  }
  const data = await call("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "content-type": "application/json" },
    body: JSON.stringify({
      model,
      messages,
      max_completion_tokens: maxTokens,
      tools: tools.map((t) => ({ type: "function", function: { name: t.name, description: t.description, parameters: t.parameters } })),
    }),
  });
  const msg = data.choices?.[0]?.message || {};
  return {
    text: (msg.content || "").trim(),
    toolCalls: (msg.tool_calls || []).map((c: any) => {
      let args = {};
      try {
        args = JSON.parse(c.function?.arguments || "{}");
      } catch {}
      return { id: c.id, name: c.function?.name, args };
    }),
    inputTokens: data.usage?.prompt_tokens || 0,
    outputTokens: data.usage?.completion_tokens || 0,
  };
}

function toGeminiSchema(schema: any): any {
  if (Array.isArray(schema)) return schema.map(toGeminiSchema);
  if (!schema || typeof schema !== "object") return schema;
  const out: any = {};
  for (const [k, v] of Object.entries(schema)) {
    out[k] = k === "type" && typeof v === "string" ? v.toUpperCase() : toGeminiSchema(v);
  }
  return out;
}

async function chatGemini({ apiKey, model, system, turns, tools, maxTokens = 2048 }: Parameters<typeof chat>[0]): Promise<ModelReply> {
  const contents = turns.map((t) => {
    if (t.role === "user") return { role: "user", parts: [{ text: t.text }] };
    if (t.role === "assistant") {
      const parts: any[] = [];
      if (t.text) parts.push({ text: t.text });
      for (const c of t.toolCalls || []) parts.push({ functionCall: { name: c.name, args: c.args } });
      return { role: "model", parts };
    }
    return { role: "user", parts: t.results.map((r) => ({ functionResponse: { name: r.name, response: { content: r.content } } })) };
  });
  const data = await call(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`, {
    method: "POST",
    headers: { "x-goog-api-key": apiKey, "content-type": "application/json" },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: system }] },
      contents,
      tools: [{ functionDeclarations: tools.map((t) => ({ name: t.name, description: t.description, parameters: toGeminiSchema(t.parameters) })) }],
      generationConfig: { maxOutputTokens: maxTokens },
    }),
  });
  const parts: any[] = data.candidates?.[0]?.content?.parts || [];
  return {
    text: parts.filter((p) => p.text).map((p) => p.text).join("\n").trim(),
    toolCalls: parts
      .filter((p) => p.functionCall)
      .map((p, i) => ({ id: `call_${i}_${p.functionCall.name}`, name: p.functionCall.name, args: p.functionCall.args || {} })),
    inputTokens: data.usageMetadata?.promptTokenCount || 0,
    outputTokens: data.usageMetadata?.candidatesTokenCount || 0,
  };
}
