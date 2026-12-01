import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/content/ContentPage";
import { SearchableAccordion } from "@/components/content/SearchableAccordion";
import { FAQS, FAQ_CATEGORIES } from "@/content/faqs";

export const metadata: Metadata = {
  title: "Frequently Asked Questions | NextHire",
  description: "Answers about NextHire accounts, job applications, recruiting, platform fees, payments, privacy and support.",
  alternates: { canonical: "/faq" },
  openGraph: { title: "NextHire FAQ", description: "Answers to common questions about NextHire.", url: "/faq" },
};

// FAQPage structured data built from the plain-text answers.
const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: FAQS.map((f) => ({
    "@type": "Question",
    name: f.question,
    acceptedAnswer: { "@type": "Answer", text: f.answer.trim() },
  })),
};

export default function FaqPage() {
  return (
    <ContentPage
      eyebrow="FAQ"
      title="Frequently asked questions"
      intro={<>Quick answers about NextHire. For step-by-step guides, see the <Link href="/help" className="text-primary font-semibold hover:underline">Help Center</Link>.</>}
    >
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }} />
      <SearchableAccordion items={FAQS} categories={FAQ_CATEGORIES} searchLabel="Search questions (e.g. fee, refund, delete account)" />
      <p className="text-sm text-on-surface-variant text-center">
        Didn&apos;t find your answer? <Link href="/contact" className="text-primary font-bold hover:underline">Contact support</Link>.
      </p>
    </ContentPage>
  );
}
