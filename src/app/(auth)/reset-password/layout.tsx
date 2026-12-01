import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Set a New Password | NextHire",
  description: "Choose a new password for your NextHire account.",
  robots: { index: false },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
