"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AiPageShell } from "@/components/ai/AiPageShell";
import { useAuth } from "@/context/AuthContext";

const PROVIDERS = [
  { id: "ANTHROPIC", name: "Anthropic Claude", keyUrl: "https://console.anthropic.com/settings/keys" },
  { id: "OPENAI", name: "OpenAI", keyUrl: "https://platform.openai.com/api-keys" },
  { id: "GEMINI", name: "Google Gemini", keyUrl: "https://aistudio.google.com/apikey" },
] as const;

const GMAIL_MESSAGES: Record<string, string> = {
  connected: "Gmail connected.",
  cancelled: "Gmail connection was cancelled.",
  invalid_state: "The Gmail sign-in expired or didn't match this session. Please try again.",
  missing_scopes: "Both Gmail permissions (read and send) are needed. Please try again and approve both.",
  not_configured: "Gmail isn't set up on NextHire yet.",
  demo: "Demo accounts are shared, so Gmail can't be connected to them.",
  error: "Gmail couldn't be connected. Please try again.",
};

const card = "bg-surface-container-lowest border border-outline-variant/20 rounded-2xl p-5 space-y-4";
const btn = "px-3 py-2 rounded-lg text-sm font-bold disabled:opacity-50";
const input = "px-3 py-2 rounded-lg bg-surface border border-outline-variant/40 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary";

export default function AiSettingsPage() {
  const { user } = useAuth();
  const [data, setData] = useState<any>(null);
  const [notice, setNotice] = useState("");
  const [keys, setKeys] = useState<Record<string, string>>({});
  const [models, setModels] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    const d = await fetch("/api/ai/settings", { cache: "no-store" }).then((r) => r.json()).catch(() => null);
    if (d?.success) setData(d);
    else setNotice(d?.error || "Couldn't load your AI settings.");
  }, []);

  useEffect(() => {
    load();
    const g = new URLSearchParams(window.location.search).get("gmail");
    if (g) setNotice(GMAIL_MESSAGES[g] || "");
  }, [load]);

  const call = async (key: string, url: string, method: string, body?: unknown) => {
    setBusy(key);
    setNotice("");
    const res = await fetch(url, {
      method,
      headers: body ? { "content-type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    }).then((r) => r.json()).catch(() => ({ success: false, error: "Network error." }));
    setBusy("");
    return res;
  };

  const saveSettings = async (patch: Record<string, unknown>) => {
    const res = await call("settings", "/api/ai/settings", "PUT", patch);
    setNotice(res.success ? "Settings saved." : res.error);
    load();
  };

  const connect = async (provider: string) => {
    const res = await call(provider, "/api/ai/connections", "POST", { provider, apiKey: keys[provider] || "" });
    setKeys((k) => ({ ...k, [provider]: "" }));
    if (res.success) {
      setModels((m) => ({ ...m, [provider]: res.models }));
      setNotice("Key verified with the provider and saved encrypted. Now choose a model.");
    } else setNotice(res.error);
    load();
  };

  const loadModels = async (provider: string) => {
    const res = await call(provider, `/api/ai/connections?provider=${provider}`, "GET");
    if (res.success) {
      setModels((m) => ({ ...m, [provider]: res.models }));
      setNotice("Connection works.");
    } else setNotice(res.error);
  };

  const chooseModel = async (provider: string, model: string) => {
    const res = await call(provider, "/api/ai/connections", "PATCH", { provider, model });
    setNotice(res.success ? `Model set to ${model}.` : res.error);
    load();
  };

  const disconnect = async (provider: string, name: string) => {
    if (!window.confirm(`Remove your ${name} key from NextHire?`)) return;
    const res = await call(provider, `/api/ai/connections?provider=${provider}`, "DELETE");
    setNotice(res.success ? `${name} disconnected. Revoke the key in your ${name} account too if you no longer need it.` : res.error);
    load();
  };

  const disconnectGmail = async () => {
    if (!window.confirm("Disconnect Gmail? NextHire's access will be revoked at Google.")) return;
    const res = await call("gmail", "/api/gmail", "DELETE");
    setNotice(res.success ? "Gmail disconnected and access revoked." : res.error);
    load();
  };

  const deleteHistory = async () => {
    if (!window.confirm("Delete all of your copilot conversations? This can't be undone.")) return;
    const res = await call("history", "/api/ai/conversations", "DELETE");
    setNotice(res.success ? `Deleted ${res.deleted} conversation(s).` : res.error);
  };

  const s = data?.settings;
  const isDemo = !!user?.isTester;

  return (
    <AiPageShell icon="tune" title="AI Settings" subtitle="Choose which AI powers your copilot, connect Gmail, and control what's stored.">
      {notice && <div role="status" className="bg-primary/10 border border-primary/30 text-on-surface text-sm rounded-xl p-3">{notice}</div>}
      {!data ? (
        <p className="text-sm text-on-surface-variant">Loading…</p>
      ) : (
        <div className="space-y-6">
          {/* Mode */}
          <section className={card} aria-labelledby="mode-h">
            <h2 id="mode-h" className="font-bold text-lg text-on-surface">Which AI should the copilot use?</h2>
            <label className="flex gap-3 items-start cursor-pointer">
              <input type="radio" name="mode" checked={s.mode === "NEXTHIRE"} onChange={() => saveSettings({ mode: "NEXTHIRE" })} disabled={busy === "settings"} className="mt-1" />
              <span className="text-sm">
                <b className="text-on-surface">NextHire AI</b> — included with your account, no setup.{" "}
                {data.managed.available
                  ? <span className="text-on-surface-variant">Used today: {data.managed.usedToday} of {data.managed.dailyLimit} requests (resets 00:00 UTC).</span>
                  : <span className="text-amber-800">Not available right now.</span>}
              </span>
            </label>
            <label className="flex gap-3 items-start cursor-pointer">
              <input
                type="radio"
                name="mode"
                checked={s.mode === "PERSONAL"}
                disabled={busy === "settings" || isDemo}
                onChange={() => {
                  const ready = data.connections.find((c: any) => c.status === "ACTIVE" && c.model);
                  if (!ready) return setNotice("Connect one of your AI providers below and choose a model first.");
                  saveSettings({ mode: "PERSONAL", personalProvider: s.personalProvider && data.connections.some((c: any) => c.provider === s.personalProvider && c.model) ? s.personalProvider : ready.provider });
                }}
                className="mt-1"
              />
              <span className="text-sm">
                <b className="text-on-surface">My own AI account</b> — use your own Anthropic, OpenAI or Gemini API key. The provider bills you directly.
                If your key stops working the copilot tells you; it never switches to NextHire AI on its own.
              </span>
            </label>
            {s.mode === "PERSONAL" && (
              <label className="flex items-center gap-2 text-sm text-on-surface">
                Provider to use:
                <select className={input} value={s.personalProvider || ""} onChange={(e) => saveSettings({ mode: "PERSONAL", personalProvider: e.target.value })}>
                  {data.connections.filter((c: any) => c.model).map((c: any) => (
                    <option key={c.provider} value={c.provider}>{PROVIDERS.find((p) => p.id === c.provider)?.name} · {c.model}</option>
                  ))}
                </select>
              </label>
            )}
          </section>

          {/* Providers */}
          <section className={card} aria-labelledby="prov-h">
            <h2 id="prov-h" className="font-bold text-lg text-on-surface">Your AI providers</h2>
            <p className="text-sm text-on-surface-variant">
              Create an API key in your provider's own console and paste it here. NextHire checks it with the provider, stores it encrypted, and never shows it again
              (only the last 4 characters). We never ask for your provider account password.
            </p>
            {isDemo && <p className="text-sm text-amber-900 bg-amber-50 border border-amber-300 rounded-lg p-2">Demo accounts are shared, so personal API keys can't be saved on them.</p>}
            {!data.canSaveKeys && <p className="text-sm text-amber-900 bg-amber-50 border border-amber-300 rounded-lg p-2">Saving API keys isn't enabled on this server yet.</p>}
            <div className="grid gap-4 lg:grid-cols-3">
              {PROVIDERS.map((p) => {
                const conn = data.connections.find((c: any) => c.provider === p.id);
                const list = models[p.id];
                return (
                  <div key={p.id} className="border border-outline-variant/30 rounded-xl p-4 space-y-3" data-testid={`provider-${p.id}`}>
                    <div className="flex items-center justify-between">
                      <b className="text-on-surface">{p.name}</b>
                      <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${!conn ? "bg-surface-container text-on-surface-variant" : conn.status === "ACTIVE" ? "bg-emerald-100 text-emerald-800" : "bg-red-100 text-red-800"}`}>
                        {!conn ? "Not connected" : conn.status === "ACTIVE" ? "Connected" : "Key not working"}
                      </span>
                    </div>
                    {conn && (
                      <div className="text-xs text-on-surface-variant space-y-1">
                        <p>Key: <span className="font-mono">{conn.keyHint}</span></p>
                        <p>Model: {conn.model || <span className="text-amber-800">choose one</span>}</p>
                        {conn.lastError && <p className="text-red-700">{conn.lastError}</p>}
                      </div>
                    )}
                    {conn && (
                      <div className="space-y-2">
                        {list ? (
                          <select className={`${input} w-full`} defaultValue={conn.model || ""} onChange={(e) => e.target.value && chooseModel(p.id, e.target.value)} aria-label={`${p.name} model`}>
                            <option value="">Choose a model…</option>
                            {list.map((m) => <option key={m} value={m}>{m}</option>)}
                          </select>
                        ) : (
                          <button type="button" className={`${btn} border border-outline-variant/50 text-on-surface w-full`} disabled={!!busy} onClick={() => loadModels(p.id)}>
                            Test connection & list models
                          </button>
                        )}
                        <button type="button" className={`${btn} text-red-700 w-full`} disabled={!!busy} onClick={() => disconnect(p.id, p.name)}>Disconnect</button>
                      </div>
                    )}
                    {!isDemo && data.canSaveKeys && (
                      <form
                        className="space-y-2"
                        onSubmit={(e) => {
                          e.preventDefault();
                          connect(p.id);
                        }}
                      >
                        <input
                          type="password"
                          autoComplete="off"
                          className={`${input} w-full`}
                          placeholder={conn ? "Paste a new key to replace" : "Paste your API key"}
                          aria-label={`${p.name} API key`}
                          value={keys[p.id] || ""}
                          onChange={(e) => setKeys((k) => ({ ...k, [p.id]: e.target.value }))}
                        />
                        <button type="submit" className={`${btn} bg-primary text-on-primary w-full`} disabled={busy === p.id || !(keys[p.id] || "").trim()}>
                          {busy === p.id ? "Checking…" : conn ? "Replace key" : "Verify & connect"}
                        </button>
                        <a href={p.keyUrl} target="_blank" rel="noopener noreferrer" className="block text-xs text-primary underline">Get a key from {p.name}</a>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Gmail */}
          <section className={card} aria-labelledby="gmail-h">
            <h2 id="gmail-h" className="font-bold text-lg text-on-surface">Gmail</h2>
            <p className="text-sm text-on-surface-variant">
              Lets the copilot search and read your email and send drafts <b>only after you review and confirm each one</b>. You sign in on Google's own page;
              NextHire never sees your Google password. You can disconnect at any time, which also revokes access at Google.
            </p>
            {data.gmail.connection ? (
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className={`font-bold ${data.gmail.connection.status === "ACTIVE" ? "text-emerald-700" : "text-red-700"}`}>
                  {data.gmail.connection.status === "ACTIVE" ? `Connected as ${data.gmail.connection.email}` : `Needs reconnecting (${data.gmail.connection.email})`}
                </span>
                {data.gmail.connection.status !== "ACTIVE" && <a href="/api/gmail/connect" className={`${btn} bg-primary text-on-primary`}>Reconnect</a>}
                <button type="button" className={`${btn} text-red-700`} onClick={disconnectGmail} disabled={busy === "gmail"}>Disconnect</button>
              </div>
            ) : !data.gmail.configured ? (
              <p className="text-sm text-amber-900">Gmail isn't set up on NextHire yet.</p>
            ) : isDemo ? (
              <p className="text-sm text-amber-900">Demo accounts are shared, so Gmail can't be connected to them.</p>
            ) : (
              <a href="/api/gmail/connect" className={`${btn} inline-block bg-primary text-on-primary`}>Connect Gmail</a>
            )}
          </section>

          {/* Privacy */}
          <section className={card} aria-labelledby="priv-h">
            <h2 id="priv-h" className="font-bold text-lg text-on-surface">Privacy & history</h2>
            <label className="flex items-center gap-2 text-sm text-on-surface">
              <input type="checkbox" checked={s.storeHistory} onChange={(e) => {
                if (!e.target.checked && !window.confirm("Turning history off deletes your saved conversations. Continue?")) return;
                saveSettings({ storeHistory: e.target.checked });
              }} />
              Save my copilot conversations
            </label>
            <label className="flex items-center gap-2 text-sm text-on-surface">
              Keep conversations for
              <select className={input} value={s.retentionDays} onChange={(e) => saveSettings({ retentionDays: Number(e.target.value) })}>
                {[7, 30, 90, 365].map((d) => <option key={d} value={d}>{d} days</option>)}
              </select>
            </label>
            <button type="button" className={`${btn} border border-red-300 text-red-700`} onClick={deleteHistory} disabled={busy === "history"}>Delete all conversations</button>
            <p className="text-xs text-on-surface-variant">
              When you use your own provider, your messages and the data the copilot looks up are sent to that provider under your agreement with them.
              With NextHire AI they are sent to NextHire's AI provider. Your conversations are private to you.
            </p>
          </section>

          {/* Usage */}
          <section className={card} aria-labelledby="use-h">
            <h2 id="use-h" className="font-bold text-lg text-on-surface">Your usage (last 30 days)</h2>
            {data.usageLast30Days.length === 0 ? (
              <p className="text-sm text-on-surface-variant">No copilot usage yet.</p>
            ) : (
              <table className="w-full text-sm">
                <thead><tr className="text-left text-on-surface-variant"><th className="py-1">AI</th><th>Requests</th><th>Tokens in</th><th>Tokens out</th></tr></thead>
                <tbody>
                  {data.usageLast30Days.map((u: any) => (
                    <tr key={`${u.mode}-${u.provider}`} className="border-t border-outline-variant/20 text-on-surface">
                      <td className="py-1">{u.mode === "NEXTHIRE" ? "NextHire AI" : `Your ${u.provider.toLowerCase()}`}</td>
                      <td>{u.requests}</td><td>{u.inputTokens.toLocaleString()}</td><td>{u.outputTokens.toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </div>
      )}
    </AiPageShell>
  );
}
