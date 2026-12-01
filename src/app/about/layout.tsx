import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About NextHire",
  description: "NextHire connects technical talent with verified employers through skill-first matching and transparent hiring workflows.",
  alternates: { canonical: "/about" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
