import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy | NextHire",
  description: "How NextHire collects, uses, shares and protects personal information, and the rights you have.",
  alternates: { canonical: "/privacy" },
  openGraph: { title: "Privacy Policy | NextHire", description: "How NextHire collects, uses, shares and protects personal information, and the rights you have.", url: "/privacy" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
