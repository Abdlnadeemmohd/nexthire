"use client";

import { AiPageShell } from "@/components/ai/AiPageShell";
import { CopilotChat, COPILOT_INFO, copilotKind } from "@/components/ai/CopilotChat";
import { useAuth } from "@/context/AuthContext";

export default function CopilotPage() {
  const { user } = useAuth();
  const kind = copilotKind(user?.role);
  return (
    <AiPageShell
      icon="auto_awesome"
      title={kind ? COPILOT_INFO[kind].title : "AI Copilot"}
      subtitle="Your AI assistant for NextHire. It only sees what your account is allowed to see, and never sends anything without your confirmation."
    >
      <CopilotChat variant="full" />
    </AiPageShell>
  );
}
