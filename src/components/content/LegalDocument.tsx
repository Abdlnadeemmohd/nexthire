import React from "react";
import Link from "next/link";
import { SITE } from "@/lib/siteConfig";

export interface LegalSection {
  id: string;
  title: string;
  body: React.ReactNode;
}

/** Legal page body: review notice, last-updated date, table of contents and numbered sections. */
export function LegalDocument({ sections }: { sections: LegalSection[] }) {
  return (
    <div className="space-y-6">
      {SITE.legalReviewPending && (
        <div role="note" className="p-4 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-sm">
          <strong>Pending legal review.</strong> This document has not yet been reviewed by a lawyer. Items shown in
          [square brackets] are still being confirmed. Questions? <Link href="/contact" className="underline font-semibold">Contact us</Link>.
        </div>
      )}
      <p className="text-xs text-on-surface-variant">Last updated: {SITE.legalLastUpdated}</p>

      <nav aria-label="Contents" className="glass-card rounded-2xl p-5 border border-outline-variant/20">
        <p className="text-xs font-bold uppercase text-on-surface-variant mb-2">Contents</p>
        <ol className="grid sm:grid-cols-2 gap-x-6 gap-y-1 text-sm list-decimal list-inside">
          {sections.map((s) => (
            <li key={s.id}>
              <a href={`#${s.id}`} className="inline-block py-1 text-primary hover:underline">{s.title}</a>
            </li>
          ))}
        </ol>
      </nav>

      <article className="glass-card rounded-3xl p-6 sm:p-10 border border-outline-variant/20 space-y-8 text-sm text-on-surface-variant leading-relaxed">
        {sections.map((s, i) => (
          <section key={s.id} id={s.id} className="space-y-3 scroll-mt-24">
            <h2 className="font-display text-lg sm:text-xl font-bold text-on-surface">
              {i + 1}. {s.title}
            </h2>
            <div className="space-y-3 [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:space-y-1 [&_strong]:text-on-surface [&_a]:text-primary [&_a]:underline">
              {s.body}
            </div>
          </section>
        ))}
      </article>
    </div>
  );
}
