"use client";

import React, { useEffect, useMemo, useState } from "react";
import Link from "next/link";

export interface AccordionItem {
  id: string;
  category: string;
  question: string;
  /** Plain-text answer is used for search; `content` (optional) is what gets rendered. */
  answer: string;
  content?: React.ReactNode;
  related?: string[];
}

/** Searchable, filterable list of expandable Q&A items (used by the Help Center and FAQ). */
export function SearchableAccordion({
  items,
  categories,
  searchLabel,
}: {
  items: AccordionItem[];
  categories: string[];
  searchLabel: string;
}) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>("All");
  const [openId, setOpenId] = useState<string | null>(null);

  // Open an item linked by URL hash (e.g. /help#reset-password)
  useEffect(() => {
    const hash = window.location.hash.slice(1);
    if (hash && items.some((i) => i.id === hash)) {
      setOpenId(hash);
      document.getElementById(hash)?.scrollIntoView({ block: "start" });
    }
  }, [items]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter(
      (i) =>
        (category === "All" || i.category === category) &&
        (!q || `${i.question} ${i.answer}`.toLowerCase().includes(q))
    );
  }, [items, query, category]);

  const byId = useMemo(() => new Map(items.map((i) => [i.id, i])), [items]);
  const groups = categories.filter((c) => visible.some((i) => i.category === c));

  function openRelated(id: string) {
    setQuery("");
    setCategory("All");
    setOpenId(id);
    requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  return (
    <div className="space-y-6">
      <div className="space-y-3">
        <label htmlFor="accordion-search" className="sr-only">{searchLabel}</label>
        <input
          id="accordion-search"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={searchLabel}
          className="w-full p-3.5 bg-surface border border-outline-variant/40 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-primary"
        />
        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          {["All", ...categories].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              aria-pressed={category === c}
              className={`px-3 py-1.5 rounded-full text-xs font-bold border transition-colors ${
                category === c
                  ? "bg-primary text-on-primary border-primary"
                  : "bg-surface border-outline-variant/40 text-on-surface-variant hover:border-primary"
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 && (
        <div className="glass-card rounded-2xl p-6 border border-outline-variant/20 text-center text-sm space-y-2">
          <p className="font-bold text-on-surface">No results for &ldquo;{query}&rdquo;</p>
          <p className="text-on-surface-variant">
            Try different words, or <Link href="/contact" className="text-primary font-bold hover:underline">contact support</Link>.
          </p>
        </div>
      )}

      {groups.map((group) => (
        <section key={group} className="space-y-2" aria-labelledby={`group-${group}`}>
          <h2 id={`group-${group}`} className="font-display text-lg font-bold text-on-surface">{group}</h2>
          <ul className="space-y-2">
            {visible
              .filter((i) => i.category === group)
              .map((item) => {
                const isOpen = openId === item.id;
                return (
                  <li key={item.id} id={item.id} className="glass-card rounded-2xl border border-outline-variant/20 scroll-mt-24">
                    <h3>
                      <button
                        type="button"
                        onClick={() => setOpenId(isOpen ? null : item.id)}
                        aria-expanded={isOpen}
                        aria-controls={`${item.id}-panel`}
                        className="w-full flex items-center justify-between gap-4 p-4 text-left text-sm font-bold text-on-surface"
                      >
                        {item.question}
                        <span aria-hidden="true" className={`text-primary text-lg transition-transform ${isOpen ? "rotate-45" : ""}`}>+</span>
                      </button>
                    </h3>
                    {isOpen && (
                      <div id={`${item.id}-panel`} className="px-4 pb-4 space-y-3 text-sm text-on-surface-variant leading-relaxed [&_a]:text-primary [&_a]:font-semibold [&_a:hover]:underline [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
                        {item.content || <p>{item.answer}</p>}
                        {item.related && item.related.length > 0 && (
                          <div className="pt-2 border-t border-outline-variant/20">
                            <p className="text-xs font-bold uppercase text-on-surface-variant mb-1">Related</p>
                            <ul className="!list-none !pl-0 space-y-1">
                              {item.related.map((rid) =>
                                byId.get(rid) ? (
                                  <li key={rid}>
                                    <button type="button" onClick={() => openRelated(rid)} className="text-primary font-semibold hover:underline text-left">
                                      {byId.get(rid)!.question}
                                    </button>
                                  </li>
                                ) : null
                              )}
                            </ul>
                          </div>
                        )}
                      </div>
                    )}
                  </li>
                );
              })}
          </ul>
        </section>
      ))}
    </div>
  );
}
