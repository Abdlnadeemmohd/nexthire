import Link from "next/link";
import { ContentPage } from "@/components/content/ContentPage";

const card = "glass-card rounded-3xl p-6 sm:p-8 border border-outline-variant/20 space-y-3";
const h2 = "font-display text-xl font-bold text-on-surface";
const body = "text-sm text-on-surface-variant leading-relaxed";

export default function AboutPage() {
  return (
    <ContentPage
      eyebrow="About NextHire"
      title="Hiring built on real skills and honest processes"
      intro="NextHire is a recruitment platform that helps job seekers show what they can actually do, and helps employers find, review and respond to candidates in a clear, accountable way."
      width="max-w-5xl"
    >
      <section className={card}>
        <h2 className={h2}>Why NextHire exists</h2>
        <p className={body}>
          Job searching often means sending applications into silence, while recruiters sort through keyword-matched resumes
          that say little about real ability. NextHire was built to make both sides of that process clearer: skills are
          front and centre, every application has a visible status, and recruiters have tools to give candidates structured
          feedback instead of no answer at all.
        </p>
      </section>

      <div className="grid md:grid-cols-2 gap-6">
        <section className={card}>
          <h2 className={h2}>Our mission</h2>
          <p className={body}>To make hiring fairer and faster by connecting people with roles based on what they can do, and by keeping both candidates and employers informed at every step.</p>
        </section>
        <section className={card}>
          <h2 className={h2}>Our vision</h2>
          <p className={body}>A hiring experience where every candidate knows where they stand and every employer can trust the listings and profiles they see.</p>
        </section>
      </div>

      <div className="grid md:grid-cols-2 gap-6">
        <section className={card}>
          <h2 className={h2}>For job seekers</h2>
          <ul className={`${body} list-disc pl-5 space-y-1.5`}>
            <li>Build a skills-focused profile and upload your resume.</li>
            <li>Search jobs with salary ranges and clear requirements.</li>
            <li>See how your skills match a role when you apply.</li>
            <li>Track every application and read feedback when recruiters share it.</li>
            <li>Control whether recruiters can find your profile.</li>
          </ul>
          <Link href="/register" className="inline-block text-sm font-bold text-primary hover:underline">Create a jobseeker account →</Link>
        </section>
        <section className={card}>
          <h2 className={h2}>For recruiters</h2>
          <ul className={`${body} list-disc pl-5 space-y-1.5`}>
            <li>Present your company with a complete profile.</li>
            <li>Post jobs and manage them from one dashboard.</li>
            <li>Move applicants through a structured hiring pipeline.</li>
            <li>Schedule interviews and send structured feedback.</li>
            <li>Search candidates who have chosen to be discoverable.</li>
          </ul>
          <Link href="/register" className="inline-block text-sm font-bold text-primary hover:underline">Create a recruiter account →</Link>
        </section>
      </div>

      <section className={card}>
        <h2 className={h2}>How we keep recruitment simple</h2>
        <p className={body}>
          Accounts are reviewed before candidates can apply or employers can post jobs, which helps keep fake listings off the
          platform. Applications follow a defined pipeline, so status changes are consistent and visible. And we only build
          what we can stand behind — if a feature isn&apos;t ready, we say so in our <Link href="/help" className="text-primary font-semibold hover:underline">Help Center</Link>.
        </p>
      </section>

      <div className="grid md:grid-cols-2 gap-6">
        <section className={card}>
          <h2 className={h2}>Transparent fees</h2>
          <p className={body}>
            NextHire plans a single, one-time platform fee in your local currency — 1 unit for job seekers and 2 units for
            recruiters — with no subscriptions and no repeat charges. You always see the exact amount before paying. Details are
            on our <Link href="/pricing" className="text-primary font-semibold hover:underline">Pricing</Link> page.
          </p>
        </section>
        <section className={card}>
          <h2 className={h2}>Privacy and security</h2>
          <p className={body}>
            Your information is shared with an employer when you apply to them, and you decide whether recruiters can discover
            your profile. We use encrypted connections, hashed passwords and strict access controls. Read our{" "}
            <Link href="/privacy" className="text-primary font-semibold hover:underline">Privacy Policy</Link>.
          </p>
        </section>
      </div>

      <section className={card}>
        <h2 className={h2}>Where we&apos;re heading</h2>
        <p className={body}>
          Our long-term goal is to become a trusted place to hire and get hired across many countries: more supported
          currencies, better tools for candidates to demonstrate their skills, and deeper insight for employers into how their
          hiring is going — while keeping the platform simple and honest.
        </p>
      </section>

      <section className="text-center space-y-3">
        <p className="text-sm text-on-surface-variant">Questions about NextHire?</p>
        <div className="flex flex-wrap justify-center gap-3">
          <Link href="/faq" className="px-5 py-2.5 rounded-full border border-outline-variant/40 text-sm font-bold text-on-surface hover:border-primary">Read the FAQ</Link>
          <Link href="/contact" className="px-5 py-2.5 rounded-full bg-primary text-on-primary text-sm font-bold hover:bg-primary-container">Contact us</Link>
        </div>
      </section>
    </ContentPage>
  );
}
