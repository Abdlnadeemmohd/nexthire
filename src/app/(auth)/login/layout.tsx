import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Sign In | NextHire",
  description: "Sign in to your NextHire candidate or recruiter account.",
  alternates: { canonical: "/login" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
