"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

export interface EmailDraft {
  id: string;
  to: string;
  subject: string;
  body: string;
  status: string;
  createdBy: string;
  error?: string | null;
}

/**
 * An email the copilot drafted. Nothing is sent until the user reviews it, presses Send and then
 * confirms the exact recipient/subject in a second step.
 */
export function DraftCard({ draft: initial, gmailEmail, isDemo }: { draft: EmailDraft; gmailEmail: string | null; isDemo?: boolean }) {
  const [draft, setDraft] = useState(initial);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => setDraft(initial), [initial]);

  const sent = draft.status === "SENT";

  const save = async () => {
    setBusy(true);
    const res = await fetch(`/api/ai/drafts/${draft.id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ to: draft.to, subject: draft.subject, body: draft.body }),
    }).then((r) => r.json()).catch(() => null);
    setBusy(false);
    setMessage(res?.success ? "Draft saved." : res?.error || "Couldn't save the draft.");
    if (res?.success) setEditing(false);
  };

  const send = async () => {
    setBusy(true);
    setMessage("");
    const res = await fetch(`/api/ai/drafts/${draft.id}/send`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ confirm: true, to: draft.to, subject: draft.subject, body: draft.body }),
    }).then((r) => r.json()).catch(() => null);
    setBusy(false);
    setConfirming(false);
    if (res?.success) {
      setDraft({ ...draft, status: "SENT" });
      setMessage(`Sent from ${gmailEmail}.`);
    } else {
      setDraft({ ...draft, status: "FAILED" });
      setMessage(res?.error || "Sending failed.");
    }
  };

  const copy = async () => {
    await navigator.clipboard?.writeText(`To: ${draft.to}\nSubject: ${draft.subject}\n\n${draft.body}`).catch(() => {});
    setMessage("Copied to clipboard.");
  };

  const field = "w-full bg-surface border border-outline-variant/40 rounded-lg px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary";

  return (
    <div className="border border-primary/30 bg-primary/5 rounded-xl p-4 space-y-3 text-sm" data-testid="draft-card">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-bold text-on-surface">
          <span className="material-symbols-outlined text-base text-primary" aria-hidden="true">mail</span>
          Email draft
        </span>
        <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${sent ? "bg-emerald-100 text-emerald-800" : draft.status === "FAILED" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-900"}`}>
          {sent ? "Sent" : draft.status === "FAILED" ? "Not sent" : "Not sent · needs your review"}
        </span>
      </div>

      {editing ? (
        <div className="space-y-2">
          <label className="block text-xs font-bold text-on-surface-variant">To
            <input className={field} value={draft.to} onChange={(e) => setDraft({ ...draft, to: e.target.value })} type="email" />
          </label>
          <label className="block text-xs font-bold text-on-surface-variant">Subject
            <input className={field} value={draft.subject} onChange={(e) => setDraft({ ...draft, subject: e.target.value })} />
          </label>
          <label className="block text-xs font-bold text-on-surface-variant">Message
            <textarea className={`${field} min-h-[160px]`} value={draft.body} onChange={(e) => setDraft({ ...draft, body: e.target.value })} />
          </label>
        </div>
      ) : (
        <div className="space-y-1 text-on-surface">
          <p><span className="text-on-surface-variant">To:</span> {draft.to || <em>no recipient yet</em>}</p>
          <p><span className="text-on-surface-variant">Subject:</span> {draft.subject}</p>
          <p className="whitespace-pre-wrap break-words [overflow-wrap:anywhere] bg-surface rounded-lg p-3 border border-outline-variant/20 max-h-64 overflow-y-auto">{draft.body}</p>
        </div>
      )}

      {!sent && (
        <div className="flex flex-wrap gap-2">
          {editing ? (
            <button type="button" onClick={save} disabled={busy} className="px-3 py-1.5 rounded-lg bg-primary text-on-primary font-bold text-xs disabled:opacity-50">Save changes</button>
          ) : (
            <button type="button" onClick={() => setEditing(true)} className="px-3 py-1.5 rounded-lg border border-outline-variant/50 font-bold text-xs text-on-surface">Edit</button>
          )}
          {gmailEmail && !isDemo ? (
            <button type="button" onClick={() => setConfirming(true)} disabled={busy || editing} className="px-3 py-1.5 rounded-lg bg-primary text-on-primary font-bold text-xs disabled:opacity-50">
              Send from Gmail…
            </button>
          ) : (
            <Link href="/settings/ai" className="px-3 py-1.5 rounded-lg border border-outline-variant/50 font-bold text-xs text-on-surface">
              {isDemo ? "Sending is off for demo accounts" : "Connect Gmail to send"}
            </Link>
          )}
          <button type="button" onClick={copy} className="px-3 py-1.5 rounded-lg border border-outline-variant/50 font-bold text-xs text-on-surface">Copy</button>
        </div>
      )}

      {confirming && (
        <div role="alertdialog" aria-label="Confirm sending" className="border border-amber-400 bg-amber-50 rounded-lg p-3 space-y-2 text-amber-950">
          <p className="font-bold">Send this email now?</p>
          <p className="text-xs">From <b>{gmailEmail}</b> to <b>{draft.to}</b> — “{draft.subject}”. It will be sent from your real Gmail account and can’t be unsent.</p>
          <div className="flex gap-2">
            <button type="button" onClick={send} disabled={busy} className="px-3 py-1.5 rounded-lg bg-primary text-on-primary font-bold text-xs disabled:opacity-50">
              {busy ? "Sending…" : "Yes, send it"}
            </button>
            <button type="button" onClick={() => setConfirming(false)} className="px-3 py-1.5 rounded-lg border border-amber-600 font-bold text-xs">Cancel</button>
          </div>
        </div>
      )}

      {(message || draft.error) && <p className="text-xs text-on-surface-variant" role="status">{message || draft.error}</p>}
    </div>
  );
}
