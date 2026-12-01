import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Help & Support | NextHire",
  description: "Answers to common questions about job search, applications, recruiter tools and your NextHire account.",
  alternates: { canonical: "/help" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
