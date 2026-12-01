import Link from "next/link";
import { ContentPage } from "@/components/content/ContentPage";
import { LegalDocument, LegalSection } from "@/components/content/LegalDocument";
import { SITE } from "@/lib/siteConfig";
import { PLATFORM_FEES_LIVE } from "@/lib/billing/feePolicy";

const sections: LegalSection[] = [
  {
    id: "who-we-are",
    title: "Who we are",
    body: (
      <>
        <p>
          NextHire (&ldquo;NextHire&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;) is an online recruitment platform at{" "}
          <a href={SITE.url}>www.nexthire.cloud</a> that connects job seekers with recruiters and employers. The platform is
          operated by {SITE.operatorName}, {SITE.operatorAddress}.
        </p>
        <p>
          This Privacy Policy explains what personal information we collect, how we use and share it, and the choices and
          rights you have. It applies to everyone who visits or uses NextHire.
        </p>
      </>
    ),
  },
  {
    id: "information-we-collect",
    title: "Information we collect",
    body: (
      <>
        <p><strong>Account information.</strong> Your name, email address, password (stored only as a one-way hash), account type (job seeker or recruiter), country or location and, if you provide it, your phone number. If you sign in with Google, we receive your name, email address and profile photo from Google.</p>
        <p><strong>Job seeker information.</strong> Profile details you add, such as your headline, summary, skills, work experience, education, certifications, projects, links, job preferences and profile photo; the jobs you save; and your applications, including cover letters, application status and any feedback or interview information recorded by recruiters.</p>
        <p><strong>Recruiter and company information.</strong> Your name, role and work email; your company&apos;s name, description, industry, size, locations, website, logo and other profile details; the jobs you post; and your activity in the hiring pipeline (status changes, notes, interview scorecards and messages).</p>
        <p><strong>Resumes and documents.</strong> Files you upload, such as your resume, and the text we extract from them to fill in your profile.</p>
        <p><strong>Messages and support requests.</strong> Messages exchanged between candidates and recruiters on NextHire, and the details you send us through the support form.</p>
        <p>
          <strong>Payment and transaction information.</strong>{" "}
          {PLATFORM_FEES_LIVE
            ? "When you pay a platform fee we record the amount, currency, country, status, receipt number and the payment provider's transaction reference. Card and bank details are entered on the payment provider's checkout and are never stored by NextHire."
            : "NextHire does not take payments at the moment. When platform fees are introduced, we will record the amount, currency, country, status, receipt number and the payment provider's transaction reference. Card and bank details will be entered on the payment provider's checkout and will not be stored by NextHire. We will update this policy before that happens."}
        </p>
        <p><strong>Device and technical information.</strong> When you sign in we record the IP address and browser/device description (user agent) to protect your account, for example to alert you about a sign-in from an unrecognised device. Our hosting provider also processes standard request logs.</p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies and similar technologies",
    body: (
      <>
        <p>
          We use one essential cookie to keep you signed in (an HttpOnly session cookie that lasts up to 7 days) and your
          browser&apos;s local storage to remember basic account details between pages. If you sign in with Google, Google&apos;s
          sign-in library also stores data in your browser.
        </p>
        <p>
          We do <strong>not</strong> use advertising cookies or third-party analytics. See our <Link href="/cookies">Cookie Policy</Link> for details.
        </p>
      </>
    ),
  },
  {
    id: "how-we-use",
    title: "How we use your information",
    body: (
      <ul>
        <li>To create and run your account, and to verify job seeker and recruiter accounts.</li>
        <li>To show jobs to job seekers and send applications to the employers you apply to.</li>
        <li>To let recruiters search for, review and contact candidates as described in &ldquo;How candidate information is shared with recruiters&rdquo;.</li>
        <li>To calculate skill-based match information by comparing the skills in your profile with the skills listed in a job.</li>
        <li>To send account, security, application and service emails and in-app notifications. You can manage non-essential notifications in your settings.</li>
        <li>To answer support requests.</li>
        <li>To keep the platform secure, prevent fraud and fake job listings, and enforce our <Link href="/terms">Terms of Service</Link>.</li>
        {PLATFORM_FEES_LIVE && <li>To process platform fee payments, issue receipts and handle refunds.</li>}
        <li>To comply with legal obligations.</li>
      </ul>
    ),
  },
  {
    id: "candidate-sharing",
    title: "How candidate information is shared with recruiters",
    body: (
      <>
        <p><strong>When you apply for a job</strong>, the recruiters of the company that posted the job can see your profile, the resume and cover letter you submit with the application, and your application history with that company.</p>
        <p>
          <strong>Discoverable profiles.</strong> Unless you turn it off, your candidate profile is discoverable: verified
          recruiters can find it in candidate search. Your contact details are masked by default and are only shared according
          to the visibility settings you choose. You can change discoverability and contact visibility at any time in your
          profile&apos;s privacy settings.
        </p>
        <p>Recruiters must use candidate information only for genuine recruitment for their own organisation, as required by our Terms of Service.</p>
      </>
    ),
  },
  {
    id: "sharing",
    title: "Other sharing and service providers",
    body: (
      <>
        <p>We do not sell your personal information. We share it only as described in this policy, including with service providers that help us run NextHire:</p>
        <ul>
          <li><strong>Hosting</strong> — Vercel (website and servers).</li>
          <li><strong>Database</strong> — a managed PostgreSQL provider [provider to be confirmed].</li>
          <li><strong>Sign-in</strong> — Google Firebase Authentication, if you sign in with Google.</li>
          <li><strong>File storage</strong> — Cloudinary, for resumes and other uploaded documents.</li>
          <li><strong>Email</strong> — Resend, to deliver account and notification emails.</li>
          <li><strong>Fonts</strong> — Google Fonts, which receives your IP address when your browser loads our fonts.</li>
          {PLATFORM_FEES_LIVE && <li><strong>Payments</strong> — Razorpay, which processes platform fee payments.</li>}
        </ul>
        <p>We may also disclose information if required by law, to protect the rights and safety of our users or the public, or as part of a merger or sale of the business, in which case this policy will continue to apply.</p>
      </>
    ),
  },
  {
    id: "storage-security",
    title: "Storage and security",
    body: (
      <>
        <p>
          We protect your information with encrypted connections (HTTPS), one-way hashed passwords, HttpOnly session cookies,
          role-based access controls that limit each account to its own data, and limits on repeated failed sign-in attempts.
        </p>
        <p>No method of transmission or storage is completely secure, and we cannot guarantee absolute security. NextHire does not currently hold any third-party security certification.</p>
      </>
    ),
  },
  {
    id: "international",
    title: "International data transfers",
    body: (
      <p>
        Our service providers may store or process your information outside your country, including in the United States.
        [Data storage regions and transfer safeguards to be confirmed.] Where the law requires it, we will take steps to make
        sure your information remains protected.
      </p>
    ),
  },
  {
    id: "retention",
    title: "Data retention",
    body: (
      <p>
        We keep your information while your account is active. When you ask us to delete your account, we delete or
        anonymise your personal information, except where we must keep certain records for legal, tax, fraud-prevention or
        dispute purposes. [Specific retention periods to be confirmed.]
      </p>
    ),
  },
  {
    id: "your-rights",
    title: "Your rights and choices",
    body: (
      <>
        <p>Depending on where you live, including under India&apos;s Digital Personal Data Protection Act, 2023, you may have the right to:</p>
        <ul>
          <li><strong>Access</strong> a summary of the personal information we hold about you.</li>
          <li><strong>Correct or update</strong> it — most details can be edited directly in your profile and settings.</li>
          <li><strong>Delete</strong> your account and personal information.</li>
          <li><strong>Withdraw consent</strong> where we rely on it, for example by making your profile non-discoverable.</li>
          <li><strong>Raise a grievance</strong> with us, and with a data protection authority where applicable.</li>
        </ul>
        <p>
          To make a request, use the <Link href="/contact?category=ACCOUNT">contact form</Link> and choose &ldquo;Account issues&rdquo;. Account
          deletion is handled by our team on request; there is no self-service delete button yet. We may need to verify your
          identity before acting on a request.
        </p>
      </>
    ),
  },
  {
    id: "children",
    title: "Children's privacy",
    body: <p>NextHire is intended for people aged 18 and over. We do not knowingly collect personal information from children. If you believe a child has created an account, please contact us and we will delete it.</p>,
  },
  {
    id: "changes",
    title: "Changes to this policy",
    body: <p>We may update this policy. We will change the &ldquo;Last updated&rdquo; date above and, for significant changes, notify signed-in users by email or in the app before the changes take effect.</p>,
  },
  {
    id: "contact",
    title: "Contact and grievance officer",
    body: (
      <>
        <p>For privacy questions or requests, use our <Link href="/contact">contact form</Link>.</p>
        <p>
          Grievance Officer: {SITE.grievanceOfficer}
          <br />
          Email: {SITE.grievanceEmail}
          <br />
          Address: {SITE.operatorAddress}
        </p>
      </>
    ),
  },
];

export default function PrivacyPage() {
  return (
    <ContentPage
      eyebrow="Legal"
      title="Privacy Policy"
      intro="How NextHire collects, uses, shares and protects your personal information."
    >
      <LegalDocument sections={sections} />
    </ContentPage>
  );
}
