import Link from "next/link";
import { ContentPage } from "@/components/content/ContentPage";
import { LegalDocument, LegalSection } from "@/components/content/LegalDocument";
import { SITE } from "@/lib/siteConfig";
import { PLATFORM_FEES_LIVE, REFUND_WINDOW_DAYS } from "@/lib/billing/feePolicy";

const sections: LegalSection[] = [
  {
    id: "acceptance",
    title: "Introduction and acceptance",
    body: (
      <>
        <p>
          These Terms of Service (&ldquo;Terms&rdquo;) govern your use of NextHire at <a href={SITE.url}>www.nexthire.cloud</a>,
          operated by {SITE.operatorName} (&ldquo;NextHire&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;). By creating an account or using NextHire you
          agree to these Terms and to our <Link href="/privacy">Privacy Policy</Link>. If you do not agree, do not use NextHire.
        </p>
        <p>You must be at least 18 years old and able to enter into a binding contract to use NextHire.</p>
      </>
    ),
  },
  {
    id: "platform",
    title: "What NextHire is",
    body: (
      <>
        <p>
          NextHire is an online platform where job seekers can create profiles, search and apply for jobs and track their
          applications, and where recruiters can create company profiles, post jobs and manage applicants.
        </p>
        <p>
          <strong>NextHire is a platform, not an employer or recruitment agency.</strong> We do not guarantee that a job seeker
          will be hired or that a recruiter will find a candidate, and we are not a party to any employment relationship formed
          through NextHire. Skill-match information is an automated comparison of listed skills and is not a hiring decision or
          recommendation.
        </p>
      </>
    ),
  },
  {
    id: "accounts",
    title: "Account registration and security",
    body: (
      <ul>
        <li>You must give accurate, current and complete information and keep it up to date.</li>
        <li>Choose an account type that matches how you use NextHire: job seeker or recruiter. One person may not hold multiple accounts of the same type to get around limits or restrictions.</li>
        <li>Accounts are reviewed by NextHire. Some features — such as applying for jobs or posting jobs — are available only after your account is verified.</li>
        <li>Keep your password confidential. You are responsible for activity on your account. Tell us immediately through the <Link href="/contact?category=SECURITY">contact form</Link> if you suspect unauthorised access.</li>
      </ul>
    ),
  },
  {
    id: "jobseekers",
    title: "Job seeker responsibilities",
    body: (
      <ul>
        <li>Your profile, resume and applications must be truthful and must not misrepresent your identity, qualifications or experience.</li>
        <li>Only upload documents you have the right to share.</li>
        <li>Use recruiter contact details and job information only for genuine job applications.</li>
      </ul>
    ),
  },
  {
    id: "recruiters",
    title: "Recruiter responsibilities",
    body: (
      <ul>
        <li>You must be authorised to recruit for the company you represent, and your company profile must be accurate.</li>
        <li>Every job you post must be a real, currently open position that you are authorised to fill.</li>
        <li>Use candidate information only to recruit for your own organisation, in line with applicable law. Do not sell, share or reuse candidate data for other purposes.</li>
        <li>Do not ask candidates to pay you or anyone else to apply, be interviewed or be hired.</li>
        <li>Make hiring decisions lawfully and without unlawful discrimination.</li>
      </ul>
    ),
  },
  {
    id: "job-postings",
    title: "Job posting rules and prohibited content",
    body: (
      <>
        <p>You must not post or send content that:</p>
        <ul>
          <li>is a fraudulent, fake, misleading or &ldquo;bait&rdquo; job listing, a pyramid or multi-level-marketing scheme, or a request for payment from candidates;</li>
          <li>misrepresents your identity, employer, salary, location or the nature of a role;</li>
          <li>is unlawful, discriminatory, harassing, abusive, defamatory, obscene or infringes anyone&apos;s rights;</li>
          <li>contains malware, spam or attempts to collect personal data for unrelated purposes;</li>
          <li>attempts to access other users&apos; accounts or data, or to interfere with NextHire&apos;s security or operation.</li>
        </ul>
        <p>We may remove content and restrict accounts that break these rules. Please report suspicious jobs through the <Link href="/contact?category=SECURITY">contact form</Link>.</p>
      </>
    ),
  },
  {
    id: "fees",
    title: "Platform fees and payment terms",
    body: PLATFORM_FEES_LIVE ? (
      <>
        <p>
          NextHire charges a one-time platform fee to activate an account: <strong>1 unit</strong> of your local currency for job
          seekers and <strong>2 units</strong> for recruiters, as shown on our <Link href="/pricing">Pricing</Link> page and at
          checkout. The exact amount and currency are shown before you pay and are charged exactly as displayed, without
          currency conversion by NextHire. Your bank may apply its own charges.
        </p>
        <ul>
          <li>The fee is charged once per eligible account. You are not charged again when you sign in.</li>
          <li>Your account is activated only after the payment provider confirms the payment. Failed or pending payments do not activate an account.</li>
          <li>Payments are processed by our payment provider. NextHire does not store card or bank details.</li>
          <li>Accounts created for NextHire demonstrations and testing are not charged.</li>
        </ul>
      </>
    ) : (
      <>
        <p>
          Creating a NextHire account is currently free. We plan to introduce a one-time platform fee to activate accounts:
          1 unit of your local currency for job seekers and 2 units for recruiters (see <Link href="/pricing">Pricing</Link>).
        </p>
        <p>We will update these Terms and tell existing users before any fee applies. No fee will be charged without being shown to you before you pay.</p>
      </>
    ),
  },
  {
    id: "refunds",
    title: "Refunds and cancellation",
    body: (
      <>
        <p>
          You may request a full refund of a platform fee within <strong>{REFUND_WINDOW_DAYS} days</strong> of payment by using
          the <Link href="/contact?category=PAYMENT">contact form</Link> (category &ldquo;Payment problems&rdquo;). When a fee is refunded, the
          account returns to unpaid status and paid access ends until the fee is paid again.
        </p>
        <p>Duplicate charges and charges where your account was not activated are refunded at any time once confirmed. Refunds are returned to the original payment method; the time it takes to appear depends on your bank.</p>
        <p>You can stop using NextHire at any time and ask us to delete your account. Closing an account after the refund window does not entitle you to a refund.</p>
        {!PLATFORM_FEES_LIVE && <p>This section will apply once platform fees are introduced.</p>}
      </>
    ),
  },
  {
    id: "suspension",
    title: "Suspension and termination",
    body: (
      <>
        <p>
          We may suspend or close an account, remove content or refuse service if we reasonably believe the account has broken
          these Terms, poses a risk to other users or to NextHire, or if required by law. Where appropriate, we will tell you
          the reason and give you a chance to respond. You can contact support if you believe an account was suspended in error.
        </p>
        <p>You may close your account at any time by asking us through the <Link href="/contact?category=ACCOUNT">contact form</Link>.</p>
      </>
    ),
  },
  {
    id: "ip",
    title: "Intellectual property",
    body: (
      <>
        <p>NextHire, its software, design and branding belong to {SITE.operatorName}. You may not copy, scrape, resell or reverse-engineer the platform.</p>
        <p>
          You keep ownership of the content you upload. You give NextHire a non-exclusive, worldwide, royalty-free licence to
          host, store, display and process that content only as needed to operate NextHire and as described in the Privacy
          Policy — for example, to show your profile to recruiters or your job posting to job seekers.
        </p>
      </>
    ),
  },
  {
    id: "third-parties",
    title: "Third-party services",
    body: <p>NextHire relies on third-party services such as hosting, sign-in with Google, file storage, email delivery{PLATFORM_FEES_LIVE ? " and payment processing" : ""}. Your use of those services may also be subject to their terms. We are not responsible for third-party websites linked from NextHire, including employer websites.</p>,
  },
  {
    id: "availability",
    title: "Platform availability",
    body: <p>We work to keep NextHire available and secure, but it is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;. We may change, suspend or discontinue features, and the platform may sometimes be unavailable for maintenance or reasons beyond our control.</p>,
  },
  {
    id: "liability",
    title: "Limitation of liability",
    body: (
      <>
        <p>
          To the extent permitted by law, NextHire is not liable for indirect or consequential losses, loss of profit or
          opportunity, or for the conduct, content, job offers or hiring decisions of other users. Our total liability to you for
          any claim relating to NextHire is limited to the amount you paid NextHire in the 12 months before the claim.
        </p>
        <p>Nothing in these Terms limits liability that cannot be limited by law, or your rights as a consumer under applicable law.</p>
      </>
    ),
  },
  {
    id: "indemnity",
    title: "Indemnification",
    body: <p>To the extent permitted by law, you agree to compensate NextHire for losses and reasonable costs arising from your breach of these Terms or your misuse of the platform, including content you post. [Scope to be confirmed by legal review.]</p>,
  },
  {
    id: "disputes",
    title: "Dispute resolution and governing law",
    body: (
      <>
        <p>If you have a complaint, please contact us first through the <Link href="/contact">contact form</Link> or our Grievance Officer ({SITE.grievanceEmail}); we will try to resolve it informally.</p>
        <p>These Terms are governed by {SITE.governingLaw}.</p>
      </>
    ),
  },
  {
    id: "changes",
    title: "Changes to these Terms",
    body: <p>We may update these Terms. We will change the &ldquo;Last updated&rdquo; date and, for significant changes, notify signed-in users before they take effect. Continuing to use NextHire after changes take effect means you accept the updated Terms.</p>,
  },
  {
    id: "contact",
    title: "Contact",
    body: (
      <p>
        Questions about these Terms: use our <Link href="/contact">contact form</Link>.
        <br />
        {SITE.operatorName}, {SITE.operatorAddress}. {SITE.operatorRegistration}
      </p>
    ),
  },
];

export default function TermsPage() {
  return (
    <ContentPage eyebrow="Legal" title="Terms of Service" intro="The rules for using NextHire as a job seeker or recruiter.">
      <LegalDocument sections={sections} />
    </ContentPage>
  );
}
