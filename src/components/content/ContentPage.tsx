import React from "react";
import { TopAppBar } from "@/components/layout/TopAppBar";
import { Footer } from "@/components/layout/Footer";

/** Shared shell for public informational pages: header, page title block, content, footer. */
export function ContentPage({
  eyebrow,
  title,
  intro,
  children,
  width = "max-w-4xl",
}: {
  eyebrow?: string;
  title: string;
  intro?: React.ReactNode;
  children: React.ReactNode;
  width?: string;
}) {
  return (
    <>
      <TopAppBar />
      <main id="main-content" className="min-h-screen bg-mesh pt-24 pb-16 px-4 sm:px-6 lg:px-8">
        <div className={`${width} mx-auto space-y-8`}>
          <header className="space-y-3">
            {eyebrow && (
              <p className="inline-block px-3 py-1 bg-primary/10 text-primary font-bold text-xs rounded-full uppercase tracking-wide">
                {eyebrow}
              </p>
            )}
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-on-surface">{title}</h1>
            {intro && <div className="text-sm sm:text-base text-on-surface-variant leading-relaxed max-w-3xl">{intro}</div>}
          </header>
          {children}
        </div>
      </main>
      <Footer />
    </>
  );
}
