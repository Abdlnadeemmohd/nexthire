"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { SUPPORT_CATEGORIES, ACCOUNT_TYPES } from "@/lib/support/categories";

type Field = "name" | "email" | "accountType" | "category" | "subject" | "message";

function validate(v: Record<Field, string>): Partial<Record<Field, string>> {
  const e: Partial<Record<Field, string>> = {};
  if (v.name.trim().length < 2) e.name = "Enter your full name.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email.trim())) e.email = "Enter a valid email address.";
  if (!v.accountType) e.accountType = "Choose your account type.";
  if (!v.category) e.category = "Choose a category.";
  if (v.subject.trim().length < 3) e.subject = "Enter a subject (at least 3 characters).";
  if (v.message.trim().length < 20) e.message = "Describe the issue in at least 20 characters.";
  return e;
}

export function ContactForm() {
  const { user } = useAuth();
  const params = useSearchParams();
  const startedAt = useRef(Date.now());
  const initialCategory = SUPPORT_CATEGORIES.some((c) => c.value === params.get("category")) ? params.get("category")! : "";

  const [values, setValues] = useState<Record<Field, string>>({
    name: "", email: "", accountType: "", category: initialCategory, subject: "", message: "",
  });
  const [website, setWebsite] = useState(""); // honeypot, hidden from people
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [serverMessage, setServerMessage] = useState("");
  const [reference, setReference] = useState("");

  useEffect(() => {
    if (!user) return;
    setValues((v) => ({
      ...v,
      name: v.name || user.name || "",
      email: v.email || user.email || "",
      accountType: v.accountType || (user.role === "JOB_SEEKER" ? "JOB_SEEKER" : user.role === "RECRUITER" ? "RECRUITER" : ""),
    }));
  }, [user]);

  const set = (f: Field) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setValues((v) => ({ ...v, [f]: e.target.value }));

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const found = validate(values);
    setErrors(found);
    if (Object.keys(found).length) return;
    setStatus("sending");
    setServerMessage("");
    try {
      const res = await fetch("/api/support/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...values, website, startedAt: startedAt.current }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.success) throw new Error(data.error || "Your request could not be sent.");
      setReference(data.reference);
      setStatus("sent");
    } catch (err: any) {
      setServerMessage(err.message);
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <div role="status" className="glass-card rounded-3xl p-8 border border-outline-variant/20 text-center space-y-3">
        <h2 className="font-display text-xl font-bold text-on-surface">Request sent</h2>
        <p className="text-sm text-on-surface-variant">
          Your reference is <strong className="text-on-surface">{reference}</strong>. We&apos;ve emailed a copy to {values.email}; replies will come to that address.
        </p>
        <Link href="/help" className="inline-block text-sm font-bold text-primary hover:underline">Back to the Help Center</Link>
      </div>
    );
  }

  const input = "w-full p-3 bg-surface border rounded-xl text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary";
  const border = (f: Field) => (errors[f] ? "border-error" : "border-outline-variant/40");
  const label = "block text-xs font-bold uppercase text-on-surface-variant mb-1";
  const err = (f: Field) => errors[f] && <p id={`${f}-error`} className="text-xs text-error mt-1">{errors[f]}</p>;
  const aria = (f: Field) => ({ "aria-invalid": !!errors[f], "aria-describedby": errors[f] ? `${f}-error` : undefined });

  return (
    <form onSubmit={handleSubmit} noValidate className="glass-card rounded-3xl p-6 sm:p-8 border border-outline-variant/20 space-y-5">
      <div className="grid sm:grid-cols-2 gap-5">
        <div>
          <label htmlFor="name" className={label}>Full name</label>
          <input id="name" autoComplete="name" value={values.name} onChange={set("name")} className={`${input} ${border("name")}`} {...aria("name")} />
          {err("name")}
        </div>
        <div>
          <label htmlFor="email" className={label}>Email address</label>
          <input id="email" type="email" autoComplete="email" value={values.email} onChange={set("email")} className={`${input} ${border("email")}`} {...aria("email")} />
          {err("email")}
        </div>
        <div>
          <label htmlFor="accountType" className={label}>Account type</label>
          <select id="accountType" value={values.accountType} onChange={set("accountType")} className={`${input} ${border("accountType")}`} {...aria("accountType")}>
            <option value="">Select…</option>
            {ACCOUNT_TYPES.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
          {err("accountType")}
        </div>
        <div>
          <label htmlFor="category" className={label}>Issue category</label>
          <select id="category" value={values.category} onChange={set("category")} className={`${input} ${border("category")}`} {...aria("category")}>
            <option value="">Select…</option>
            {SUPPORT_CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
          {err("category")}
        </div>
      </div>
      <div>
        <label htmlFor="subject" className={label}>Subject</label>
        <input id="subject" maxLength={150} value={values.subject} onChange={set("subject")} className={`${input} ${border("subject")}`} {...aria("subject")} />
        {err("subject")}
      </div>
      <div>
        <label htmlFor="message" className={label}>Message</label>
        <textarea id="message" rows={6} maxLength={5000} value={values.message} onChange={set("message")}
          placeholder="What happened, what you expected, and any reference numbers (never include passwords or card numbers)."
          className={`${input} ${border("message")} resize-y`} {...aria("message")} />
        {err("message")}
      </div>
      {/* Honeypot: hidden from people, often filled in by bots */}
      <div aria-hidden="true" className="absolute -left-[9999px] w-px h-px overflow-hidden">
        <label htmlFor="website">Leave this empty</label>
        <input id="website" tabIndex={-1} autoComplete="off" value={website} onChange={(e) => setWebsite(e.target.value)} />
      </div>
      {status === "error" && <p role="alert" className="p-3 rounded-xl bg-error-container/40 text-error text-sm font-semibold">{serverMessage}</p>}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <p className="text-xs text-on-surface-variant">Attachments aren&apos;t supported yet. Please describe the issue in the message.</p>
        <button type="submit" disabled={status === "sending"}
          className="px-6 py-3 bg-primary text-on-primary rounded-full font-bold text-sm hover:bg-primary-container disabled:opacity-60 min-h-[44px]">
          {status === "sending" ? "Sending…" : "Send request"}
        </button>
      </div>
    </form>
  );
}
