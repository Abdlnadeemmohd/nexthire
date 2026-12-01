import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Hiring Companies | NextHire",
  description: "Explore verified technology employers hiring engineering, product and data talent on NextHire.",
  alternates: { canonical: "/companies" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
