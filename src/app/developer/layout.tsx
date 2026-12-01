import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About the Developer | NextHire",
  description: "Product authorship and credits for the NextHire platform.",
  alternates: { canonical: "/developer" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
