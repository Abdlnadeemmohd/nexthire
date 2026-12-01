import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Cookie Policy | NextHire",
  description: "The essential cookie and browser storage NextHire uses. No advertising cookies or third-party analytics.",
  alternates: { canonical: "/cookies" },
  openGraph: { title: "Cookie Policy | NextHire", description: "The essential cookie and browser storage NextHire uses. No advertising cookies or third-party analytics.", url: "/cookies" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
