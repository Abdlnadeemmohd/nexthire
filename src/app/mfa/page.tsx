"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";

/** Two-step verification for owner/admin accounts. Required on every new sign-in. */
export default function MfaPage() {
  const [state, setState] = useState<"loading" | "enroll" | "verify" | "done" | "error">("loading");
  const [setup, setSetup] = useState<{ secret: string; otpauthUri: string } | null>(null);
  const [code, setCode] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    fetch("/api/auth/mfa", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (!d.success) {
          setState("error");
          setMessage(d.error || "Please sign in as an administrator.");
        } else if (d.verified) setState("done");
        else setState(d.enrolled ? "verify" : "enroll");
      })
      .catch(() => setState("error"));
  }, []);

  const post = (body: unknown) =>
    fetch("/api/auth/mfa", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) })
      .then((r) => r.json())
      .catch(() => ({ success: false, error: "Network error." }));

  const startEnroll = async () => {
    setBusy(true);
    const d = await post({ action: "enroll" });
    setBusy(false);
    if (d.success) setSetup({ secret: d.secret, otpauthUri: d.otpauthUri });
    else setMessage(d.error);
  };

  const verify = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    const d = await post({ action: "verify", code });
    setBusy(false);
    if (d.success) {
      // Refresh stored session data so the app no longer treats this session as pending.
      try {
        localStorage.removeItem("nexthire_auth_user_session");
        sessionStorage.removeItem("nexthire_auth_user_session");
      } catch {}
      window.location.href = "/admin";
    } else {
      setMessage(d.error);
      setCode("");
    }
  };

  const codeForm = (
    <form onSubmit={verify} className="space-y-3">
      <label className="block text-sm font-bold text-on-surface">6-digit code from your authenticator app
        <input
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="[0-9 ]{6,7}"
          maxLength={7}
          value={code}
          onChange={(e) => setCode(e.target.value)}
          className="mt-1 w-full px-3 py-2 rounded-lg border border-outline-variant/40 bg-surface text-lg tracking-widest text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          autoFocus
        />
      </label>
      <button type="submit" disabled={busy || code.replace(/\s/g, "").length !== 6} className="w-full py-2 rounded-lg bg-primary text-on-primary font-bold disabled:opacity-50">
        {busy ? "Checking…" : "Verify"}
      </button>
    </form>
  );

  return (
    <main className="min-h-screen flex items-center justify-center bg-surface p-4">
      <div className="w-full max-w-md bg-surface-container-lowest border border-outline-variant/20 rounded-2xl p-6 space-y-4 shadow-sm">
        <div className="flex items-center gap-2">
          <span className="material-symbols-outlined text-primary text-2xl" aria-hidden="true">verified_user</span>
          <h1 className="text-xl font-bold text-on-surface">Two-step verification</h1>
        </div>
        {state === "loading" && <p className="text-sm text-on-surface-variant">Checking…</p>}
        {state === "error" && (
          <p className="text-sm text-on-surface">{message || "Something went wrong."} <Link href="/login" className="text-primary underline">Sign in</Link></p>
        )}
        {state === "done" && (
          <p className="text-sm text-on-surface">This session is verified. <Link href="/admin" className="text-primary underline">Go to the dashboard</Link></p>
        )}
        {state === "verify" && (
          <>
            <p className="text-sm text-on-surface-variant">Owner accounts need a code from your authenticator app each time you sign in.</p>
            {codeForm}
          </>
        )}
        {state === "enroll" && !setup && (
          <>
            <p className="text-sm text-on-surface-variant">
              Owner accounts must use two-step verification. You'll need an authenticator app such as Google Authenticator, Microsoft Authenticator or 1Password.
            </p>
            <button type="button" onClick={startEnroll} disabled={busy} className="w-full py-2 rounded-lg bg-primary text-on-primary font-bold disabled:opacity-50">Set up now</button>
          </>
        )}
        {state === "enroll" && setup && (
          <>
            <ol className="text-sm text-on-surface list-decimal pl-5 space-y-1">
              <li>In your authenticator app, choose “Add account” → “Enter a setup key”.</li>
              <li>Account: your email. Key type: time-based.</li>
              <li>Enter this key, then type the 6-digit code it shows.</li>
            </ol>
            <p className="font-mono text-center text-base break-all bg-surface-container rounded-lg p-3 select-all" data-testid="mfa-secret">
              {setup.secret.replace(/(.{4})/g, "$1 ").trim()}
            </p>
            <a href={setup.otpauthUri} className="block text-center text-xs text-primary underline">On this phone? Open in your authenticator app</a>
            <p className="text-xs text-on-surface-variant">This key is shown only once. Don't share it or take screenshots of it.</p>
            {codeForm}
          </>
        )}
        {message && state !== "error" && <p role="alert" className="text-sm text-red-700">{message}</p>}
      </div>
    </main>
  );
}
