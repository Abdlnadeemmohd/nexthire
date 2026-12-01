import type { Metadata } from "next";
import Link from "next/link";
import { ContentPage } from "@/components/content/ContentPage";
import { PricingPlans, PricingRules } from "@/components/content/PricingPlans";
import { PLANNED_FEES } from "@/lib/billing/feePolicy";

export const metadata: Metadata = {
  title: "Pricing & Plans | NextHire",
  description: "NextHire platform fees for job seekers and recruiters: a one-time fee of 1 or 2 units of your local currency.",
  alternates: { canonical: "/pricing" },
  openGraph: { title: "NextHire Pricing", description: "Simple, one-time platform fees for job seekers and recruiters.", url: "/pricing" },
};

export default function PricingPage() {
  const fees = PLANNED_FEES.map((f) => ({ country: f.country, currency: f.currency, jobSeeker: f.jobSeeker * 100, recruiter: f.recruiter * 100 }));
  return (
    <ContentPage
      eyebrow="Pricing"
      title="Simple, one-time platform fees"
      intro="One small fee per account, in your own currency — no subscriptions, and you never pay again when you sign in."
      width="max-w-5xl"
    >
      <div role="note" className="p-4 rounded-2xl bg-primary/5 border border-primary/30 text-sm text-on-surface">
        <strong>Registration is currently free.</strong> The fees below are coming soon. We&apos;ll announce the start date, and
        you&apos;ll always see the exact amount before you pay.
      </div>
      <PricingPlans fees={fees} />
      <PricingRules />
      <p className="text-sm text-on-surface-variant">
        Questions? See the <Link href="/faq" className="text-primary font-semibold hover:underline">FAQ</Link> or{" "}
        <Link href="/contact" className="text-primary font-semibold hover:underline">contact us</Link>.
      </p>
    </ContentPage>
  );
}
