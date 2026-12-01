import Link from "next/link";
import type { AccordionItem } from "@/components/content/SearchableAccordion";
import { PLATFORM_FEES_LIVE, REFUND_WINDOW_DAYS } from "@/lib/billing/feePolicy";

export const FAQ_CATEGORIES = [
  "General",
  "Jobseekers",
  "Recruiters",
  "Registration and Login",
  "Platform Fees",
  "Payments",
  "Job Applications",
  "Account Management",
  "Privacy and Security",
  "Technical Support",
];

const FEES_NOT_LIVE = "Platform fees are not live yet, so nothing is charged today.";

/** FAQ entries. Answers describe only what NextHire does today. */
export const FAQS: AccordionItem[] = [
  // General
  {
    id: "what-is-nexthire",
    category: "General",
    question: "What is NextHire?",
    answer: "NextHire is an online recruitment platform where job seekers build profiles and apply for jobs, and recruiters post jobs and manage applicants. It compares the skills in your profile with the skills a job needs.",
  },
  {
    id: "guarantee",
    category: "General",
    question: "Does NextHire guarantee a job or a hire?",
    answer: "No. NextHire is a platform that connects job seekers and employers. Hiring decisions are made by employers, and NextHire is not a party to any employment relationship.",
  },
  {
    id: "where-available",
    category: "General",
    question: "Where is NextHire available?",
    answer: "Anyone can browse jobs. Jobs can be in any country or remote; each listing shows its location.",
  },

  // Jobseekers
  {
    id: "jobseeker-start",
    category: "Jobseekers",
    question: "How do I get started as a job seeker?",
    answer: "Register as a job seeker, complete your profile and upload your resume. Once your account is verified you can apply for jobs.",
    content: <p>Register as a job seeker, complete your profile and upload your resume (PDF or DOCX, up to 5 MB). Once the NextHire team verifies your account you can apply. See the <Link href="/help#candidate-profile">Help Center</Link>.</p>,
  },
  {
    id: "skill-match",
    category: "Jobseekers",
    question: "How is the skill match calculated?",
    answer: "When you apply, we compare the skills listed in your profile with the skills the job lists and show the share that match. It is an automated comparison, not a hiring decision.",
  },

  // Recruiters
  {
    id: "recruiters-post",
    category: "Recruiters",
    question: "How can recruiters post jobs?",
    answer: "Register as an employer with your company name, complete your company profile, and once your account and company are verified use Post a Job.",
    content: <p>Register as an employer with your company name and complete your company profile. Once your account and company are verified, use <strong>Post a Job</strong>. Listings must be real, open positions — see the <Link href="/terms#job-postings">job posting rules</Link>.</p>,
  },
  {
    id: "recruiter-plans",
    category: "Recruiters",
    question: "Are there paid recruiter plans?",
    answer: "Not yet. Recruiters can use the free trial, which includes one active job posting and limited candidate searches. Paid plans will be announced on the Pricing page.",
  },

  // Registration and Login
  {
    id: "free-to-register",
    category: "Registration and Login",
    question: "Is NextHire free to register?",
    answer: PLATFORM_FEES_LIVE
      ? "Registration requires a one-time platform fee: 1 unit of your local currency for job seekers, 2 units for recruiters."
      : "Yes, registration is currently free. A one-time platform fee is planned: 1 unit of local currency for job seekers, 2 units for recruiters.",
    content: <p>{PLATFORM_FEES_LIVE ? "Activating an account requires a one-time platform fee: 1 unit of your local currency for job seekers and 2 units for recruiters." : "Yes — registration is currently free. We plan to introduce a one-time platform fee of 1 unit of local currency for job seekers and 2 units for recruiters, and will announce it before it applies."} See <Link href="/pricing">Pricing</Link>.</p>,
  },
  {
    id: "google-signin",
    category: "Registration and Login",
    question: "Can I sign in with Google?",
    answer: "Yes. Use Continue with Google on the sign-in page. Other social sign-in options are not available.",
  },
  {
    id: "forgot-password",
    category: "Registration and Login",
    question: "I forgot my password. What do I do?",
    answer: "Use Forgot Password on the sign-in page. We email a link that works once and expires after 1 hour.",
    content: <p>Use <Link href="/forgot-password">Forgot Password</Link> on the sign-in page. We email a link that works once and expires after 1 hour.</p>,
  },

  // Platform Fees
  {
    id: "jobseeker-fee",
    category: "Platform Fees",
    question: "What is the jobseeker platform fee?",
    answer: `A one-time fee of 1 unit of your local currency, for example INR 1, USD 1 or GBP 1. ${PLATFORM_FEES_LIVE ? "" : FEES_NOT_LIVE}`,
  },
  {
    id: "recruiter-fee",
    category: "Platform Fees",
    question: "What is the recruiter platform fee?",
    answer: `A one-time fee of 2 units of your local currency, for example INR 2, USD 2 or AED 2. ${PLATFORM_FEES_LIVE ? "" : FEES_NOT_LIVE}`,
  },
  {
    id: "fee-by-country",
    category: "Platform Fees",
    question: "How are fees calculated by country?",
    answer: "Each supported country has a fee set in its own currency: 1 unit for job seekers and 2 for recruiters. You choose or confirm your country before paying, the amount is shown first, and it is charged exactly as shown with no conversion by NextHire.",
    content: <p>Each supported country has a fee set in its own currency — 1 unit for job seekers, 2 for recruiters. You confirm your country, see the exact amount before paying, and are charged exactly that amount with no conversion by NextHire. The current list is on the <Link href="/pricing">Pricing</Link> page.</p>,
  },
  {
    id: "pay-every-login",
    category: "Platform Fees",
    question: "Do I pay again every time I log in?",
    answer: "No. The platform fee is charged once per account. Signing in again never charges you.",
  },

  // Payments
  {
    id: "payment-fails",
    category: "Payments",
    question: "What happens if my payment fails?",
    answer: PLATFORM_FEES_LIVE
      ? "Your account is not activated and you are not charged for access. You can try again. If money left your account but you weren't activated, contact support."
      : FEES_NOT_LIVE,
  },
  {
    id: "refund",
    category: "Payments",
    question: "Can I get a refund?",
    answer: `Yes, you can request a full refund within ${REFUND_WINDOW_DAYS} days of payment through the contact form. Paid access ends when the refund is processed. Duplicate charges are refunded automatically.`,
    content: <p>Yes — request a full refund within {REFUND_WINDOW_DAYS} days of payment through the <Link href="/contact?category=PAYMENT">contact form</Link>. Paid access ends when the refund is processed. Duplicate charges are refunded automatically. See the <Link href="/terms#refunds">refund terms</Link>.</p>,
  },
  {
    id: "card-storage",
    category: "Payments",
    question: "Does NextHire store my card details?",
    answer: "No. Card and bank details are entered on the payment provider's checkout and are never stored by NextHire.",
  },

  // Job Applications
  {
    id: "how-apply",
    category: "Job Applications",
    question: "How do I apply for a job?",
    answer: "Open a job and select Apply Now. You need a verified job seeker account. Closed jobs show No longer accepting applications.",
    content: <p>Open a job from <Link href="/jobs">Find Jobs</Link> and select <strong>Apply Now</strong>. You need a verified job seeker account. Jobs that are closed show &ldquo;No longer accepting applications&rdquo;.</p>,
  },
  {
    id: "track-apps",
    category: "Job Applications",
    question: "How do I track my applications?",
    answer: "Go to Applications to see each application's status, history and any recruiter feedback. You can also withdraw an application there.",
  },
  {
    id: "rejection-feedback",
    category: "Job Applications",
    question: "Will I get feedback if I'm not selected?",
    answer: "Recruiters can send structured feedback, such as missing skills or suggested certifications, when they reject an application. Feedback appears in Applications when a recruiter provides it.",
  },

  // Account Management
  {
    id: "delete-account",
    category: "Account Management",
    question: "How do I delete my account?",
    answer: "Go to Settings, Data Privacy & Deletion, and select Request account deletion, or contact support under Account issues. Our team confirms your identity and deletes the account.",
    content: <p>Go to <strong>Settings → Data Privacy &amp; Deletion</strong> and select <strong>Request account deletion</strong>, or use the <Link href="/contact?category=ACCOUNT">contact form</Link>. Our team confirms your identity and deletes the account.</p>,
  },
  {
    id: "change-email",
    category: "Account Management",
    question: "Can I change my email address?",
    answer: "Changing your sign-in email isn't available in the app yet. Contact support under Account issues and we will help.",
  },
  {
    id: "change-password",
    category: "Account Management",
    question: "How do I change my password?",
    answer: "Go to Settings, Password & Security, enter your current password and a new one. Other devices are signed out.",
  },

  // Privacy and Security
  {
    id: "data-protection",
    category: "Privacy and Security",
    question: "How is my personal information protected?",
    answer: "We use encrypted connections, hashed passwords, secure session cookies, role-based access controls and limits on failed sign-in attempts. Companies see your application details only when you apply, and you control whether recruiters can find your profile.",
    content: <p>We use encrypted connections (HTTPS), hashed passwords, secure session cookies, role-based access controls and limits on failed sign-in attempts. Companies see your application only when you apply to them, and you control whether recruiters can find your profile. Read the <Link href="/privacy">Privacy Policy</Link>.</p>,
  },
  {
    id: "who-sees-profile",
    category: "Privacy and Security",
    question: "Who can see my profile?",
    answer: "Companies you apply to. If your profile is discoverable (on by default), verified recruiters can find it with your contact details masked. You can turn discoverability off.",
  },
  {
    id: "suspicious-job",
    category: "Privacy and Security",
    question: "A job asked me to pay money. What should I do?",
    answer: "Don't pay. Legitimate jobs on NextHire never ask candidates for money. Report it through the contact form under Security concerns.",
    content: <p>Don&apos;t pay. Legitimate jobs on NextHire never ask candidates for money. Report it through the <Link href="/contact?category=SECURITY">contact form</Link> under &ldquo;Security concerns&rdquo;.</p>,
  },

  // Technical Support
  {
    id: "contact-support",
    category: "Technical Support",
    question: "How do I contact support?",
    answer: "Use the contact form on the Contact page. Choose a category and we'll reply by email.",
    content: <p>Use the <Link href="/contact">contact form</Link>, choose a category and describe the issue. We reply by email.</p>,
  },
  {
    id: "browsers",
    category: "Technical Support",
    question: "Which browsers are supported?",
    answer: "NextHire is designed for current versions of Chrome, Edge, Firefox and Safari on desktop and mobile. If a page doesn't load, refresh it or try another browser, then contact support.",
  },
];
