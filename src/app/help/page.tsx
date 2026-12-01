import Link from "next/link";
import { ContentPage } from "@/components/content/ContentPage";
import { SearchableAccordion } from "@/components/content/SearchableAccordion";
import { HELP_ARTICLES, HELP_CATEGORIES } from "@/content/helpArticles";

export default function HelpCenterPage() {
  return (
    <ContentPage
      eyebrow="Help Center"
      title="How can we help?"
      intro="Step-by-step answers for job seekers and recruiters. Search, or browse by topic."
    >
      <SearchableAccordion items={HELP_ARTICLES} categories={HELP_CATEGORIES} searchLabel="Search help articles (e.g. resume, reset password, refund)" />

      <aside className="glass-card rounded-3xl p-6 sm:p-8 border border-outline-variant/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-lg font-bold text-on-surface">Still need help?</h2>
          <p className="text-sm text-on-surface-variant">Send us a message and we&apos;ll reply by email. You can also check the <Link href="/faq" className="text-primary font-semibold hover:underline">FAQ</Link>.</p>
        </div>
        <Link href="/contact" className="px-6 py-3 bg-primary text-on-primary rounded-full font-bold text-sm hover:bg-primary-container whitespace-nowrap">
          Contact support
        </Link>
      </aside>
    </ContentPage>
  );
}
