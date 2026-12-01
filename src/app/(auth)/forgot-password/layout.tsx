import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Reset Password | NextHire",
  description: "Reset the password for your NextHire account.",
  alternates: { canonical: "/forgot-password" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
