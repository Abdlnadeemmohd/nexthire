"use client";

import React, { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { AuthHeader } from "@/components/layout/AuthHeader";

function ResetPasswordForm() {
  const token = useSearchParams().get("token") || "";
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError("Use at least 8 characters.");
    if (password !== confirm) return setError("The two passwords don't match.");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, newPassword: password }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || "Could not reset your password.");
      setDone(true);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const input = "w-full p-3 bg-surface border border-outline-variant/40 rounded-xl focus:outline-none focus:ring-2 focus:ring-primary text-on-surface";

  if (!token) {
    return (
      <div className="text-center space-y-4 text-sm">
        <p className="text-on-surface-variant">This page needs the link from your reset email.</p>
        <Link href="/forgot-password" className="text-primary font-bold hover:underline">Request a new reset link</Link>
      </div>
    );
  }

  if (done) {
    return (
      <div className="text-center space-y-4 text-sm">
        <p className="text-on-surface">Your password has been updated. You&apos;ve been signed out of other devices.</p>
        <Link href="/login" className="inline-block px-6 py-2.5 bg-primary text-on-primary font-bold text-xs rounded-full">
          Sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4 text-xs">
      <div className="space-y-1">
        <label htmlFor="new-password" className="block text-outline font-bold uppercase">New password</label>
        <input id="new-password" type="password" autoComplete="new-password" required minLength={8}
          value={password} onChange={(e) => setPassword(e.target.value)} className={input} />
      </div>
      <div className="space-y-1">
        <label htmlFor="confirm-password" className="block text-outline font-bold uppercase">Confirm new password</label>
        <input id="confirm-password" type="password" autoComplete="new-password" required minLength={8}
          value={confirm} onChange={(e) => setConfirm(e.target.value)} className={input} />
      </div>
      {error && (
        <p role="alert" className="p-3 bg-error-container/40 text-error font-bold rounded-xl">
          {error}{" "}
          {error.includes("expired") && <Link href="/forgot-password" className="underline">Request a new link</Link>}
        </p>
      )}
      <button type="submit" disabled={loading}
        className="w-full py-3 bg-primary text-on-primary font-bold text-xs rounded-full hover:bg-primary-container transition-all shadow-md min-h-[44px] disabled:opacity-60">
        {loading ? "Saving…" : "Set new password"}
      </button>
    </form>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-screen bg-mesh flex flex-col">
      <AuthHeader currentAction="reset" />
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6">
        <div className="w-full max-w-md glass-card rounded-3xl p-8 border border-white/60 shadow-2xl space-y-6">
          <h1 className="font-display text-2xl font-bold text-on-surface text-center">Set a new password</h1>
          <Suspense fallback={<p className="text-center text-sm text-on-surface-variant">Loading…</p>}>
            <ResetPasswordForm />
          </Suspense>
        </div>
      </main>
    </div>
  );
}
