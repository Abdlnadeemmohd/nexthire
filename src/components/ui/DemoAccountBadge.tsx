"use client";

import { useAuth } from "@/context/AuthContext";

/** Always-visible marker so demo/QA sessions are never mistaken for real customer accounts. */
export function DemoAccountBadge() {
  const { user } = useAuth();
  if (!user?.isTester) return null;
  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 px-3 py-1.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300 text-xs font-bold shadow-md pointer-events-none"
    >
      Demo account · test data only · no real payments
    </div>
  );
}
