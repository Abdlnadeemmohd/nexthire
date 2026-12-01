import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Create an Account | NextHire",
  description: "Join NextHire as a candidate or recruiter.",
  alternates: { canonical: "/register" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
