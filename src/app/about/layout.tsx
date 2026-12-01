import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "About NextHire",
  description: "NextHire is a skills-first recruitment platform with transparent fees and clear, accountable hiring for job seekers and employers.",
  alternates: { canonical: "/about" },
  openGraph: { title: "About NextHire", description: "NextHire is a skills-first recruitment platform with transparent fees and clear, accountable hiring for job seekers and employers.", url: "/about" },
};

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
