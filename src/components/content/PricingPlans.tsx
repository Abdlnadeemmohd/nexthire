import Link from "next/link";
import { formatMoney } from "@/lib/billing/format";
import { REFUND_WINDOW_DAYS } from "@/lib/billing/feePolicy";

export interface CountryFeeRow {
  country: string;
  currency: string;
  /** Minor units (100 = 1.00) */
  jobSeeker: number;
  recruiter: number;
}

const JOBSEEKER_FEATURES = [
  "Create a jobseeker account",
  "Build your candidate profile",
  "Upload your resume (PDF or DOCX)",
  "Search and filter available jobs",
  "Apply for jobs",
  "Track your applications and feedback",
  "Manage your account and privacy",
];

const RECRUITER_FEATURES = [
  "Create a recruiter account",
  "Manage your company profile",
  "Create job listings",
  "Pause, reopen or delete listings",
  "Review applications in a hiring pipeline",
  "Search and manage discoverable candidates",
  "Access the recruiter dashboard",
];

function PlanCard({ id, title, units, features, fees, pick }: {
  id: string; title: string; units: number; features: string[]; fees: CountryFeeRow[]; pick: (f: CountryFeeRow) => number;
}) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="glass-card rounded-3xl p-6 sm:p-8 border border-outline-variant/20 space-y-5 scroll-mt-24">
      <div className="space-y-1">
        <h2 id={`${id}-title`} className="font-display text-xl font-bold text-on-surface">{title}</h2>
        <p className="text-3xl font-display font-bold text-primary">{units} {units === 1 ? "unit" : "units"}</p>
        <p className="text-sm text-on-surface-variant">of your local currency, once per account</p>
      </div>
      <ul className="space-y-2 text-sm text-on-surface">
        {features.map((f) => (
          <li key={f} className="flex gap-2"><span aria-hidden="true" className="text-primary font-bold">✓</span>{f}</li>
        ))}
      </ul>
      <table className="w-full text-sm">
        <caption className="text-left text-xs font-bold uppercase text-on-surface-variant pb-2">Fee by country</caption>
        <tbody>
          {fees.map((f) => (
            <tr key={f.country} className="border-t border-outline-variant/20">
              <th scope="row" className="py-2 text-left font-normal text-on-surface-variant">{f.country}</th>
              <td className="py-2 text-right font-semibold text-on-surface">{formatMoney(pick(f), f.currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function PricingPlans({ fees }: { fees: CountryFeeRow[] }) {
  return (
    <div className="grid md:grid-cols-2 gap-6">
      <PlanCard id="jobseekers" title="Jobseeker" units={1} features={JOBSEEKER_FEATURES} fees={fees} pick={(f) => f.jobSeeker} />
      <PlanCard id="recruiters" title="Recruiter" units={2} features={RECRUITER_FEATURES} fees={fees} pick={(f) => f.recruiter} />
    </div>
  );
}

export function PricingRules() {
  return (
    <section className="glass-card rounded-3xl p-6 sm:p-8 border border-outline-variant/20 space-y-3 text-sm text-on-surface-variant">
      <h2 className="font-display text-lg font-bold text-on-surface">How fees work</h2>
      <ul className="list-disc pl-5 space-y-1.5">
        <li>Fees depend on your account type: job seekers pay 1 unit, recruiters pay 2 units.</li>
        <li>The amount is set per country, in that country&apos;s currency. You confirm your country before paying.</li>
        <li>You see the exact amount before checkout, and it is charged exactly as shown — NextHire doesn&apos;t convert currencies. Your bank may add its own charges.</li>
        <li>You pay once per account. Signing in again never charges you.</li>
        <li>You can request a refund within {REFUND_WINDOW_DAYS} days of payment. See the <Link href="/terms#refunds" className="text-primary font-semibold hover:underline">refund terms</Link>.</li>
        <li>Your country isn&apos;t listed? Payments aren&apos;t available there yet — <Link href="/contact" className="text-primary font-semibold hover:underline">contact us</Link>.</li>
      </ul>
    </section>
  );
}
