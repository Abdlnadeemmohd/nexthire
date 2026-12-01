"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { DraftCard, type EmailDraft } from "@/components/ai/DraftCard";

type Kind = "jobseeker" | "recruiter" | "owner";

export function copilotKind(role?: string): Kind | null {
  if (role === "JOB_SEEKER") return "jobseeker";
  if (role === "RECRUITER" || role === "RECRUITER_MANAGER" || role === "COMPANY_ADMIN") return "recruiter";
  if (role === "PLATFORM_ADMIN") return "owner";
  return null;
}

export const COPILOT_INFO: Record<Kind, { title: string; intro: string; prompts: string[] }> = {
  jobseeker: {
    title: "Career Copilot",
    intro: "I can review your profile, find matching jobs, explain your fit for a role, track your applications and draft emails for you to review.",
    prompts: [
      "How can I improve my profile?",
      "Find open jobs that match my skills",
      "Where do my applications stand?",
      "Help me prepare for an interview",
      "Draft a follow-up email for my latest application",
    ],
  },
  recruiter: {
    title: "Recruiter Copilot",
    intro: "I can summarise your pipeline, review applicants to your jobs on job-related skills, improve job descriptions, suggest interview questions and draft candidate emails.",
    prompts: [
      "Summarise my hiring pipeline",
      "Which of my jobs need attention?",
      "Compare the applicants for my newest job",
      "Improve the description of my newest job",
      "Suggest interview questions for my newest job",
    ],
  },
  owner: {
    title: "Owner Copilot",
    intro: "I can report on users, jobs, applications, revenue records, security, system health and AI usage. I'm read-only: admin actions stay in the dashboard with confirmation.",
    prompts: [
      "Give me today's platform overview",
      "Show sign-ups and applications over the last 14 days",
      "Is anything wrong with security or system health?",
      "What revenue has actually been collected?",
      "How much AI usage did NextHire pay for this month?",
    ],
  },
};

interface Msg {
  role: "user" | "assistant";
  content: string;
  draftIds?: string[];
}

interface Conversation {
  id: string;
  title: string;
  updatedAt: string;
}

export function CopilotChat({ variant = "full" }: { variant?: "full" | "drawer" }) {
  const { user } = useAuth();
  const kind = copilotKind(user?.role);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [search, setSearch] = useState("");
  const [conversationId, setConversationId] = useState<string>("");
  const [messages, setMessages] = useState<Msg[]>([]);
  const [drafts, setDrafts] = useState<Record<string, EmailDraft>>({});
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ text: string; code?: string } | null>(null);
  const [status, setStatus] = useState<{ mode: string; label: string; gmailEmail: string | null } | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  const loadStatus = useCallback(async () => {
    const data = await fetch("/api/ai/settings", { cache: "no-store" }).then((r) => r.json()).catch(() => null);
    if (!data?.success) return;
    const s = data.settings;
    const personal = data.connections.find((c: any) => c.provider === s.personalProvider);
    setStatus({
      mode: s.mode,
      label:
        s.mode === "PERSONAL"
          ? personal?.model ? `Your ${s.personalProvider.toLowerCase()} account · ${personal.model}` : "Your own AI account · not set up"
          : data.managed.available ? `NextHire AI · ${data.managed.usedToday}/${data.managed.dailyLimit} today` : "NextHire AI · not available",
      gmailEmail: data.gmail.connection?.status === "ACTIVE" ? data.gmail.connection.email : null,
    });
  }, []);

  const loadConversations = useCallback(async (q = "") => {
    const data = await fetch(`/api/ai/conversations${q ? `?q=${encodeURIComponent(q)}` : ""}`, { cache: "no-store" }).then((r) => r.json()).catch(() => null);
    if (data?.success) setConversations(data.conversations);
  }, []);

  useEffect(() => {
    if (!kind) return;
    loadStatus();
    loadConversations();
  }, [kind, loadStatus, loadConversations]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, loading]);

  const openConversation = async (id: string) => {
    setError(null);
    const data = await fetch(`/api/ai/conversations/${id}`, { cache: "no-store" }).then((r) => r.json()).catch(() => null);
    if (!data?.success) return setError({ text: data?.error || "Couldn't open that conversation." });
    setConversationId(id);
    setMessages(data.conversation.messages.map((m: any) => ({ role: m.role, content: m.content })));
  };

  const newChat = () => {
    setConversationId("");
    setMessages([]);
    setError(null);
  };

  const deleteConversation = async (id: string) => {
    if (!window.confirm("Delete this conversation? This can't be undone.")) return;
    await fetch(`/api/ai/conversations/${id}`, { method: "DELETE" });
    if (id === conversationId) newChat();
    loadConversations(search);
  };

  const send = async (text: string) => {
    const message = text.trim();
    if (!message || loading) return;
    setInput("");
    setError(null);
    setMessages((m) => [...m, { role: "user", content: message }]);
    setLoading(true);
    const data = await fetch("/api/ai/chat", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ message, conversationId: conversationId || undefined }),
    }).then((r) => r.json()).catch(() => null);
    setLoading(false);

    if (!data?.success) {
      setError({ text: data?.error || "The copilot couldn't be reached. Check your connection and try again.", code: data?.code });
      return;
    }
    setMessages((m) => [...m, { role: "assistant", content: data.reply, draftIds: data.draftIds }]);
    if (data.conversationId) setConversationId(data.conversationId);
    if (data.draftIds?.length) {
      const d = await fetch(`/api/ai/drafts?ids=${data.draftIds.join(",")}`, { cache: "no-store" }).then((r) => r.json()).catch(() => null);
      if (d?.success) setDrafts((prev) => ({ ...prev, ...Object.fromEntries(d.drafts.map((x: EmailDraft) => [x.id, x])) }));
    }
    loadStatus();
    loadConversations(search);
  };

  if (!user) return null;
  if (!kind) return <p className="p-6 text-sm text-on-surface-variant">The copilot isn't available for this account type.</p>;
  const info = COPILOT_INFO[kind];

  const history = (
    <aside className="flex flex-col gap-2 min-h-0" aria-label="Conversation history">
      <button type="button" onClick={newChat} className="flex items-center justify-center gap-1 px-3 py-2 rounded-xl bg-primary text-on-primary text-sm font-bold">
        <span className="material-symbols-outlined text-base" aria-hidden="true">add</span> New chat
      </button>
      <input
        value={search}
        onChange={(e) => {
          setSearch(e.target.value);
          loadConversations(e.target.value);
        }}
        placeholder="Search conversations"
        aria-label="Search conversations"
        className="px-3 py-2 rounded-xl bg-surface border border-outline-variant/40 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
      />
      <ul className="flex-1 overflow-y-auto space-y-1">
        {conversations.length === 0 && <li className="text-xs text-on-surface-variant px-2 py-3">No saved conversations yet.</li>}
        {conversations.map((c) => (
          <li key={c.id} className={`group flex items-center rounded-lg ${c.id === conversationId ? "bg-primary/10" : "hover:bg-surface-container"}`}>
            <button type="button" onClick={() => openConversation(c.id)} className="flex-1 text-left px-3 py-2 text-sm text-on-surface truncate">
              {c.title}
              <span className="block text-[11px] text-on-surface-variant">{new Date(c.updatedAt).toLocaleDateString()}</span>
            </button>
            <button type="button" onClick={() => deleteConversation(c.id)} aria-label={`Delete conversation ${c.title}`} className="p-2 text-outline hover:text-red-600">
              <span className="material-symbols-outlined text-base" aria-hidden="true">delete</span>
            </button>
          </li>
        ))}
      </ul>
    </aside>
  );

  const chat = (
    <section className="flex flex-col min-h-0 flex-1" aria-label={info.title}>
      <div className="flex items-center justify-between gap-2 px-1 pb-3 flex-wrap">
        <span className="text-xs text-on-surface-variant flex items-center gap-1" data-testid="ai-mode">
          <span className="material-symbols-outlined text-sm" aria-hidden="true">memory</span>
          {status?.label || "Checking AI settings…"}
        </span>
        <div className="flex gap-3 text-xs font-bold">
          {variant === "drawer" && (
            <>
              <button type="button" onClick={newChat} className="text-primary">New chat</button>
              <Link href="/copilot" className="text-primary">Open workspace</Link>
            </>
          )}
          <Link href="/settings/ai" className="text-primary">AI settings</Link>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto space-y-4 pr-1" aria-live="polite">
        {messages.length === 0 && (
          <div className="space-y-3">
            <p className="text-sm text-on-surface leading-relaxed">{info.intro}</p>
            {user.isTester && (
              <p className="text-xs bg-amber-50 border border-amber-300 text-amber-900 rounded-lg p-2">
                Demo account: you're seeing sample data. Email sending and personal API keys are turned off.
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              {info.prompts.map((p) => (
                <button key={p} type="button" onClick={() => send(p)} className="px-3 py-1.5 rounded-full border border-outline-variant/50 bg-surface text-xs text-on-surface hover:border-primary">
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex flex-col gap-2 ${m.role === "user" ? "items-end" : "items-start"}`}>
            <div className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap break-words [overflow-wrap:anywhere] min-w-0 ${m.role === "user" ? "bg-primary text-on-primary rounded-br-none" : "bg-surface-container-low border border-outline-variant/20 text-on-surface rounded-bl-none"}`}>
              {m.content}
            </div>
            {m.draftIds?.map((id) => drafts[id] && (
              <div key={id} className="w-full max-w-[90%]">
                <DraftCard draft={drafts[id]} gmailEmail={status?.gmailEmail || null} isDemo={user.isTester} />
              </div>
            ))}
          </div>
        ))}
        {loading && (
          <div className="flex items-center gap-2 text-xs text-on-surface-variant" role="status">
            <span className="material-symbols-outlined text-base animate-spin" aria-hidden="true">progress_activity</span> Thinking…
          </div>
        )}
        {error && (
          <div role="alert" className="text-sm bg-red-50 border border-red-200 text-red-900 rounded-xl p-3 space-y-1">
            <p>{error.text}</p>
            {["NOT_CONFIGURED", "DISABLED", "QUOTA", "NO_PERSONAL_KEY", "INVALID_KEY"].includes(error.code || "") && (
              <Link href="/settings/ai" className="font-bold underline">Open AI settings</Link>
            )}
          </div>
        )}
        <div ref={endRef} />
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          send(input);
        }}
        className="pt-3"
      >
        <div className="relative">
          <textarea
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                send(input);
              }
            }}
            rows={2}
            maxLength={4000}
            placeholder={`Message ${info.title}…`}
            aria-label={`Message ${info.title}`}
            className="w-full resize-none pl-4 pr-12 py-3 bg-surface-container-low border border-outline-variant/40 rounded-2xl text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary"
          />
          <button type="submit" disabled={loading || !input.trim()} aria-label="Send message" className="absolute right-2 bottom-3 p-2 bg-primary text-on-primary rounded-xl disabled:opacity-40">
            <span className="material-symbols-outlined text-base" aria-hidden="true">send</span>
          </button>
        </div>
        <p className="text-[11px] text-on-surface-variant mt-1">AI can make mistakes. Check important details. Emails are only sent after you confirm.</p>
      </form>
    </section>
  );

  if (variant === "drawer") return <div className="flex flex-col h-full min-h-0 p-4">{chat}</div>;

  return (
    <div className="grid grid-cols-1 md:grid-cols-[260px_1fr] gap-4 h-[calc(100vh-12rem)] min-h-[480px]">
      <div className="hidden md:flex flex-col min-h-0">{history}</div>
      <details className="md:hidden">
        <summary className="text-sm font-bold text-primary cursor-pointer">Conversation history</summary>
        <div className="mt-2 max-h-72 flex flex-col">{history}</div>
      </details>
      <div className="flex flex-col min-h-0 bg-surface-container-lowest border border-outline-variant/20 rounded-2xl p-4">{chat}</div>
    </div>
  );
}
