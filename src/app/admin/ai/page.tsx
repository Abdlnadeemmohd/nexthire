"use client";

import React, { useCallback, useEffect, useState } from "react";
import { AiPageShell } from "@/components/ai/AiPageShell";

const NAMES: Record<string, string> = { ANTHROPIC: "Anthropic Claude", OPENAI: "OpenAI", GEMINI: "Google Gemini" };
const card = "bg-surface-container-lowest border border-outline-variant/20 rounded-2xl p-5 space-y-3";

export default function AdminAiPage() {
  const [data, setData] = useState<any>(null);
  const [notice, setNotice] = useState("");
  const [limits, setLimits] = useState<Record<string, string>>({});

  const load = useCallback(async () => {
    const d = await fetch("/api/admin/ai", { cache: "no-store" }).then((r) => r.json()).catch(() => null);
    if (d?.success) setData(d);
    else setNotice(d?.error || "Couldn't load AI administration.");
  }, []);
  useEffect(() => { load(); }, [load]);

  const update = async (provider: string, patch: Record<string, unknown>, description: string) => {
    if (!window.confirm(`${description}\n\nThis affects every user of NextHire AI. Continue?`)) return;
    const res = await fetch("/api/admin/ai", {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ provider, confirm: true, ...patch }),
    }).then((r) => r.json()).catch(() => null);
    setNotice(res?.success ? "Saved and recorded in the audit log." : res?.error || "Couldn't save.");
    load();
  };

  return (
    <AiPageShell icon="smart_toy" title="AI Administration" subtitle="NextHire-managed AI: availability, per-user limits and usage. API keys are never shown here." requiredPortal="admin">
      {notice && <div role="status" className="bg-primary/10 border border-primary/30 text-sm rounded-xl p-3 text-on-surface">{notice}</div>}
      {!data ? <p className="text-sm text-on-surface-variant">Loading…</p> : (
        <div className="space-y-6">
          <section className={card}>
            <h2 className="font-bold text-lg text-on-surface">NextHire AI configuration</h2>
            {data.managed.configured ? (
              <p className="text-sm text-on-surface">Provider: <b>{NAMES[data.managed.provider]}</b> · Model: <b>{data.managed.model}</b> · Cost estimates: {data.managed.pricingConfigured ? "on" : "off (set price variables to enable)"}</p>
            ) : (
              <p className="text-sm text-amber-900">Not configured. Set NEXTHIRE_AI_PROVIDER, NEXTHIRE_AI_API_KEY and NEXTHIRE_AI_MODEL in the server environment.</p>
            )}
          </section>

          <section className={card}>
            <h2 className="font-bold text-lg text-on-surface">Providers & limits</h2>
            <div className="grid gap-4 md:grid-cols-3">
              {data.providers.map((p: any) => (
                <div key={p.provider} className="border border-outline-variant/30 rounded-xl p-4 space-y-2 text-sm">
                  <b className="text-on-surface">{NAMES[p.provider]}</b>
                  <p className={p.enabled ? "text-emerald-700" : "text-red-700"}>{p.enabled ? "Enabled" : "Turned off"}</p>
                  <button type="button" className="px-3 py-1.5 rounded-lg border border-outline-variant/50 font-bold text-xs text-on-surface"
                    onClick={() => update(p.provider, { enabled: !p.enabled }, `${p.enabled ? "Turn off" : "Turn on"} NextHire AI via ${NAMES[p.provider]}.`)}>
                    {p.enabled ? "Turn off" : "Turn on"}
                  </button>
                  <label className="block text-xs text-on-surface-variant">Daily requests per user
                    <div className="flex gap-2 mt-1">
                      <input type="number" min={0} max={10000} className="w-24 px-2 py-1 rounded-lg border border-outline-variant/40 bg-surface text-on-surface"
                        value={limits[p.provider] ?? p.dailyUserLimit} onChange={(e) => setLimits((l) => ({ ...l, [p.provider]: e.target.value }))} />
                      <button type="button" className="px-3 py-1 rounded-lg bg-primary text-on-primary font-bold text-xs"
                        onClick={() => update(p.provider, { dailyUserLimit: Number(limits[p.provider] ?? p.dailyUserLimit) }, `Set the ${NAMES[p.provider]} daily limit to ${limits[p.provider] ?? p.dailyUserLimit} requests per user.`)}>
                        Save
                      </button>
                    </div>
                  </label>
                </div>
              ))}
            </div>
          </section>

          <section className={card}>
            <h2 className="font-bold text-lg text-on-surface">Usage (last 30 days)</h2>
            {data.usageLast30Days.length === 0 ? <p className="text-sm text-on-surface-variant">No AI usage yet.</p> : (
              <table className="w-full text-sm">
                <thead><tr className="text-left text-on-surface-variant"><th className="py-1">Paid by</th><th>Provider</th><th>Requests</th><th>Tokens in / out</th><th>Est. cost</th></tr></thead>
                <tbody>{data.usageLast30Days.map((u: any) => (
                  <tr key={`${u.mode}-${u.provider}`} className="border-t border-outline-variant/20 text-on-surface">
                    <td className="py-1">{u.mode === "NEXTHIRE" ? "NextHire" : "User's own key"}</td><td>{NAMES[u.provider]}</td><td>{u.requests}</td>
                    <td>{u.inputTokens.toLocaleString()} / {u.outputTokens.toLocaleString()}</td>
                    <td>{u.estimatedCostUsd != null ? `$${u.estimatedCostUsd.toFixed(2)}` : "—"}</td>
                  </tr>))}
                </tbody>
              </table>
            )}
            <p className="text-xs text-on-surface-variant">Users with their own key: {Object.entries(data.personalConnectionsByProvider).map(([k, v]) => `${NAMES[k]} ${v}`).join(", ") || "none"}.</p>
          </section>

          <section className={card}>
            <h2 className="font-bold text-lg text-on-surface">Heaviest NextHire AI users (30 days)</h2>
            {data.topManagedUsers.length === 0 ? <p className="text-sm text-on-surface-variant">None yet.</p> : (
              <ul className="text-sm text-on-surface space-y-1">{data.topManagedUsers.map((u: any) => (
                <li key={u.id}>{u.email} <span className="text-on-surface-variant">({u.role}{u.isTester ? ", demo" : ""})</span> — {u.requests} requests</li>
              ))}</ul>
            )}
          </section>
        </div>
      )}
    </AiPageShell>
  );
}
