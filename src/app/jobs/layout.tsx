import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Browse Tech Jobs | NextHire",
  description: "Search verified technology roles with transparent salary bands, structured review timelines and recruiter feedback.",
  alternates: { canonical: "/jobs" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
