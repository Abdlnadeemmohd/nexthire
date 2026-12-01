import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | NextHire",
  description: "The rules for using NextHire as a job seeker or recruiter, including platform fees, refunds and job posting rules.",
  alternates: { canonical: "/terms" },
  openGraph: { title: "Terms of Service | NextHire", description: "The rules for using NextHire as a job seeker or recruiter, including platform fees, refunds and job posting rules.", url: "/terms" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
