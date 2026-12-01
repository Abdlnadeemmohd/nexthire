import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/content/ContentPage";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Contact Support | NextHire",
  description: "Contact the NextHire support team about your account, job applications, recruiting, payments or security.",
  alternates: { canonical: "/contact" },
  openGraph: { title: "Contact Support | NextHire", description: "Get help from the NextHire support team.", url: "/contact" },
};

export default function ContactPage() {
  return (
    <ContentPage
      eyebrow="Support"
      title="Contact support"
      intro={
        <>
          Tell us what you need help with and we&apos;ll reply by email. Many questions are already answered in the{" "}
          <Link href="/help" className="text-primary font-semibold hover:underline">Help Center</Link> and{" "}
          <Link href="/faq" className="text-primary font-semibold hover:underline">FAQ</Link>.
        </>
      }
      width="max-w-3xl"
    >
      <Suspense fallback={<p className="text-sm text-on-surface-variant">Loading form…</p>}>
        <ContactForm />
      </Suspense>
    </ContentPage>
  );
}
