import type { Metadata } from "next";

export const metadata: Metadata = { title: "Two-step verification | NextHire", robots: { index: false } };

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
