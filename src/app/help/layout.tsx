import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Help Center | NextHire",
  description: "Step-by-step help for NextHire job seekers and recruiters: registration, applications, job posting, payments and account security.",
  alternates: { canonical: "/help" },
  openGraph: { title: "Help Center | NextHire", description: "Step-by-step help for NextHire job seekers and recruiters: registration, applications, job posting, payments and account security.", url: "/help" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
