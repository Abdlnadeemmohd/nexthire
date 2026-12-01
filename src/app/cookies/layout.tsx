import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cookie Policy | NextHire",
  description: "How NextHire uses cookies and similar technologies.",
  alternates: { canonical: "/cookies" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
