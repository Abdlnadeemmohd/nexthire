import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Terms of Service | NextHire",
  description: "The terms that govern your use of NextHire.",
  alternates: { canonical: "/terms" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
