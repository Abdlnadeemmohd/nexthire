import Link from "next/link";
import type { AccordionItem } from "@/components/content/SearchableAccordion";
import { PLATFORM_FEES_LIVE, REFUND_WINDOW_DAYS } from "@/lib/billing/feePolicy";

export const HELP_CATEGORIES = [
  "Getting Started",
  "Jobseeker Help",
  "Recruiter Help",
  "Payments and Billing",
  "Account and Security",
];

const contact = (category: string, label = "contact support") => <Link href={`/contact?category=${category}`}>{label}</Link>;

const NOT_LIVE = "Platform fees are not live yet. Creating and using a NextHire account is currently free.";

/**
 * Help Center articles. Only features that exist today are described; anything not built yet says so.
 * `answer` is the plain-text version used for search.
 */
export const HELP_ARTICLES: AccordionItem[] = [
  // ---------------- Getting Started ----------------
  {
    id: "register",
    category: "Getting Started",
    question: "How do I register?",
    answer: "Go to Sign Up, choose Register as Job Seeker or Register as Employer, fill in your details and accept the Terms. You can also continue with Google.",
    content: (
      <ol>
        <li>Select <Link href="/register">Sign Up</Link> at the top of any page.</li>
        <li>Choose <strong>Register as Job Seeker</strong> or <strong>Register as Employer</strong>.</li>
        <li>Enter your details, create a password and accept the Terms of Service and Privacy Policy.</li>
        <li>Or select <strong>Continue with Google</strong> on the sign-in page to use your Google account.</li>
      </ol>
    ),
    related: ["account-type", "verify-account"],
  },
  {
    id: "login",
    category: "Getting Started",
    question: "How do I sign in?",
    answer: "Select Sign In, choose Candidate Login or Recruiter Login, and enter your email and password, or continue with Google.",
    content: (
      <p>
        Open <Link href="/login">Sign In</Link>, choose <strong>Candidate Login</strong> or <strong>Recruiter Login</strong>, then enter your
        email and password — or select <strong>Continue with Google</strong> if you registered with Google.
      </p>
    ),
    related: ["login-issues", "reset-password"],
  },
  {
    id: "account-type",
    category: "Getting Started",
    question: "Which account type should I choose?",
    answer: "Choose Job Seeker if you are looking for work. Choose Employer (recruiter) if you hire for a company. Recruiters must give a company name.",
    content: (
      <ul>
        <li><strong>Job Seeker</strong> — build a profile, upload a resume, search and apply for jobs, and track applications.</li>
        <li><strong>Employer / Recruiter</strong> — create a company profile, post jobs and manage applicants. You must give your company name when you register.</li>
      </ul>
    ),
    related: ["register"],
  },
  {
    id: "verify-account",
    category: "Getting Started",
    question: "How is my account verified?",
    answer: "The NextHire team reviews new accounts. Job seekers need a verified account to apply for jobs; recruiters need a verified account and company to post jobs.",
    content: (
      <>
        <p>The NextHire team reviews new accounts. Until your account is verified:</p>
        <ul>
          <li>Job seekers can build their profile and browse jobs, but cannot apply yet.</li>
          <li>Recruiters can set up their company profile, but cannot post jobs until both their account and company are verified.</li>
        </ul>
        <p>If verification is taking long, {contact("ACCOUNT")}.</p>
      </>
    ),
    related: ["create-company"],
  },
  {
    id: "update-profile",
    category: "Getting Started",
    question: "How do I update my profile information?",
    answer: "Job seekers edit their details on the Profile page; recruiters use Recruiter Profile and Company Profile.",
    content: <p>Job seekers go to <strong>Profile</strong>. Recruiters go to <strong>Recruiter Profile</strong> for personal details and <strong>Company Profile</strong> for company details. Changes are saved to your account straight away when you save.</p>,
  },

  // ---------------- Jobseeker Help ----------------
  {
    id: "candidate-profile",
    category: "Jobseeker Help",
    question: "How do I create a strong candidate profile?",
    answer: "Add your headline, summary, skills, work experience, education, certifications and projects on the Profile page. Skills are used to calculate your skill match with jobs.",
    content: <p>On your <strong>Profile</strong> page, add a headline, summary, skills, experience, education, certifications, projects and links. The skills you list are compared with each job&apos;s required skills to calculate your skill match when you apply.</p>,
    related: ["upload-resume", "profile-visibility"],
  },
  {
    id: "upload-resume",
    category: "Jobseeker Help",
    question: "How do I upload my resume?",
    answer: "On the Profile page use the resume upload. PDF or DOCX files up to 5 MB are accepted. You can also build one in Resume Studio.",
    content: <p>On your <strong>Profile</strong> page, use the resume upload to add a PDF or DOCX file up to 5 MB. Your resume is stored securely and is shared with a company only when you apply to its job (or as your profile visibility settings allow). You can also build a resume in <strong>Resume Studio</strong>.</p>,
    related: ["apply"],
  },
  {
    id: "search-jobs",
    category: "Jobseeker Help",
    question: "How do I search for jobs?",
    answer: "Open Find Jobs and search by title, skill or keyword. Filter by location, category, employment type and remote roles, and sort by newest or salary.",
    content: <p>Open <Link href="/jobs">Find Jobs</Link>. Search by job title, skill or keyword, then filter by location, category, employment type and remote-only, and sort by newest or highest salary. Select a job to see full details.</p>,
    related: ["apply"],
  },
  {
    id: "apply",
    category: "Jobseeker Help",
    question: "How do I apply for a job?",
    answer: "Open the job and select Apply Now. You need to be signed in with a verified job seeker account. Closed jobs show No longer accepting applications.",
    content: (
      <>
        <p>Open the job and select <strong>Apply Now</strong>, then confirm your resume and optional cover letter. You need a verified job seeker account to apply.</p>
        <p>If a job shows <strong>No longer accepting applications</strong>, it has been closed by the employer. You cannot apply twice to the same job while an application is active.</p>
      </>
    ),
    related: ["track-applications", "verify-account"],
  },
  {
    id: "track-applications",
    category: "Jobseeker Help",
    question: "How do I track my applications?",
    answer: "Go to Applications to see each application's status and history, read recruiter feedback, and withdraw an application.",
    content: <p>Go to <strong>Applications</strong> to see each application&apos;s current status and history, read feedback the recruiter has shared, and withdraw an application if you no longer want to be considered.</p>,
  },
  {
    id: "notifications",
    category: "Jobseeker Help",
    question: "How do I manage notifications?",
    answer: "In Settings, Notification Preferences, turn email notifications on or off and choose a digest frequency. Security emails are always sent.",
    content: <p>Go to <strong>Settings → Notification Preferences</strong> to turn email notifications on or off and choose how often you receive a summary email. Security emails, such as password changes, are always sent.</p>,
  },
  {
    id: "profile-visibility",
    category: "Jobseeker Help",
    question: "Who can see my profile?",
    answer: "Companies you apply to can see your profile and application. If your profile is discoverable (the default), verified recruiters can find it; contact details stay masked unless you choose otherwise.",
    content: <p>Companies you apply to can see your profile, resume and application. By default your profile is also <strong>discoverable</strong> by verified recruiters in candidate search, with your contact details masked. You can turn discoverability off and choose how your contact details are shared in your profile&apos;s privacy settings. See the <Link href="/privacy#candidate-sharing">Privacy Policy</Link>.</p>,
  },
  {
    id: "jobseeker-settings",
    category: "Jobseeker Help",
    question: "How do I manage my account settings?",
    answer: "Settings lets you change your password, manage notifications and request account deletion.",
    content: <p><strong>Settings</strong> lets you change your password, manage email notifications and request account deletion.</p>,
  },
  {
    id: "jobseeker-payment-history",
    category: "Jobseeker Help",
    question: "Where is my payment history?",
    answer: PLATFORM_FEES_LIVE ? "Open your profile menu and select Payment History to see payments and receipts." : NOT_LIVE,
    content: <p>{PLATFORM_FEES_LIVE ? "Open your profile menu and select Payment History to see every payment and download receipts." : NOT_LIVE}</p>,
  },

  // ---------------- Recruiter Help ----------------
  {
    id: "register-recruiter",
    category: "Recruiter Help",
    question: "How do I register as a recruiter?",
    answer: "Select Sign Up, choose Register as Employer and enter your details including your official company email and company name.",
    content: <p>Select <Link href="/register">Sign Up</Link>, choose <strong>Register as Employer</strong>, and enter your details, official company email and company name. Your account and company are then reviewed by NextHire.</p>,
    related: ["verify-account", "create-company"],
  },
  {
    id: "create-company",
    category: "Recruiter Help",
    question: "How do I set up my company profile?",
    answer: "Open Company Profile in the recruiter menu and add your company description, industry, size, locations, website, logo, benefits and tech stack.",
    content: <p>Open <strong>Company Profile</strong> and add your description, industry, size, locations, website, logo, benefits and tech stack. A complete, accurate profile helps verification and helps candidates trust your listings.</p>,
  },
  {
    id: "post-job",
    category: "Recruiter Help",
    question: "How do I post a job?",
    answer: "Select Post a Job, fill in the title, description, requirements, location, salary range, employment type and skills, then publish. Your account and company must be verified.",
    content: <p>Select <strong>Post a Job</strong>, fill in the title, description, responsibilities, requirements, location, salary range, employment type and required skills, then publish. Your account and company must be verified first. Every job must be a real, open position — see the <Link href="/terms#job-postings">job posting rules</Link>.</p>,
    related: ["manage-jobs"],
  },
  {
    id: "manage-jobs",
    category: "Recruiter Help",
    question: "How do I manage my job listings?",
    answer: "Your recruiter dashboard lists your jobs. Each job's menu lets you view applicants, pause hiring or reopen the job, or delete it. Editing a posted job isn't available yet.",
    content: <p>Your <strong>recruiter dashboard</strong> lists all your jobs. Each job&apos;s menu lets you view its applicants, <strong>Pause Hiring</strong> (the job stops accepting applications) or <strong>Reopen</strong> it, or delete it. Editing a job after it&apos;s posted isn&apos;t available yet.</p>,
  },
  {
    id: "review-applications",
    category: "Recruiter Help",
    question: "How do I review applications?",
    answer: "Open Applicants to see candidates for your jobs, view resumes, move candidates through pipeline stages, schedule interviews and send structured feedback.",
    content: <p>Open <strong>Applicants</strong> to see everyone who applied to your company&apos;s jobs. View profiles and resumes, move candidates between pipeline stages, schedule interviews, and send structured feedback when you reject an application.</p>,
    related: ["manage-candidates"],
  },
  {
    id: "manage-candidates",
    category: "Recruiter Help",
    question: "How do I find and manage candidates?",
    answer: "Candidates lets you search discoverable candidate profiles. Contact details are shared according to each candidate's privacy settings and your plan.",
    content: <p><strong>Candidates</strong> lets you search profiles that candidates have made discoverable. Contact details are shared only as each candidate&apos;s privacy settings and your plan allow. Use candidate data only to recruit for your own organisation.</p>,
  },
  {
    id: "recruiter-settings",
    category: "Recruiter Help",
    question: "Where are recruiter settings?",
    answer: "Settings covers password, notifications and account deletion requests. Recruiter Profile and Company Profile hold your personal and company details.",
    content: <p><strong>Settings</strong> covers your password, notifications and account deletion requests. Your personal and company details are under <strong>Recruiter Profile</strong> and <strong>Company Profile</strong>.</p>,
  },
  {
    id: "recruiter-payment-history",
    category: "Recruiter Help",
    question: "Where is my recruiter payment history?",
    answer: PLATFORM_FEES_LIVE ? "Open your profile menu and select Payment History." : `${NOT_LIVE} Paid recruiter plans are not available yet either.`,
    content: <p>{PLATFORM_FEES_LIVE ? "Open your profile menu and select Payment History to see payments and receipts." : `${NOT_LIVE} Paid recruiter plans are not available yet either; the free trial is.`}</p>,
  },

  // ---------------- Payments and Billing ----------------
  {
    id: "platform-fees",
    category: "Payments and Billing",
    question: "What are the platform fees?",
    answer: PLATFORM_FEES_LIVE
      ? "A one-time fee: 1 unit of your local currency for job seekers and 2 units for recruiters, charged once per account."
      : "Platform fees are not live yet. Planned: a one-time fee of 1 unit of local currency for job seekers and 2 units for recruiters.",
    content: (
      <p>
        {PLATFORM_FEES_LIVE
          ? "NextHire charges a one-time fee to activate an account: 1 unit of your local currency for job seekers and 2 units for recruiters. You pay once; signing in again never charges you."
          : "Platform fees are not live yet — registration is currently free. We plan a one-time fee of 1 unit of local currency for job seekers and 2 units for recruiters."}{" "}
        See <Link href="/pricing">Pricing</Link>.
      </p>
    ),
    related: ["currencies", "refunds"],
  },
  {
    id: "currencies",
    category: "Payments and Billing",
    question: "Which countries and currencies are supported?",
    answer: "Fees are set per country in local currency: India (INR), United States (USD), Saudi Arabia (SAR), UAE (AED), UK (GBP), Canada (CAD) and Australia (AUD). More countries can be added.",
    content: <p>Fees are set per country and charged in that country&apos;s currency, with no conversion by NextHire. The initial list is India (INR), United States (USD), Saudi Arabia (SAR), UAE (AED), United Kingdom (GBP), Canada (CAD) and Australia (AUD). {PLATFORM_FEES_LIVE ? "If your country isn't listed at checkout, payments aren't available there yet — please contact support." : ""}</p>,
  },
  {
    id: "payment-methods",
    category: "Payments and Billing",
    question: "Which payment methods can I use?",
    answer: PLATFORM_FEES_LIVE ? "Payments are processed by Razorpay; available methods are shown at checkout and depend on your country." : NOT_LIVE,
    content: <p>{PLATFORM_FEES_LIVE ? "Payments are processed securely by Razorpay. The available methods (such as cards, UPI or netbanking) are shown at checkout and depend on your country. NextHire never sees or stores your card details." : NOT_LIVE}</p>,
  },
  {
    id: "payment-success",
    category: "Payments and Billing",
    question: "What happens after a successful payment?",
    answer: "Your account is activated as soon as the payment provider confirms the payment, and a receipt is added to your payment history.",
    content: <p>{PLATFORM_FEES_LIVE ? "As soon as the payment provider confirms your payment, your account is activated and a receipt appears in Payment History. You will not be asked to pay again." : NOT_LIVE}</p>,
  },
  {
    id: "payment-failed",
    category: "Payments and Billing",
    question: "What if my payment fails?",
    answer: "A failed payment never activates your account and you are not charged for access. You can try again from the activation page.",
    content: <p>{PLATFORM_FEES_LIVE ? "A failed payment never activates your account, and any authorisation hold is released by your bank. You can try again from the activation page. If money left your account but you weren't activated, " : NOT_LIVE}{PLATFORM_FEES_LIVE && contact("PAYMENT")}{PLATFORM_FEES_LIVE && "."}</p>,
    related: ["payment-pending"],
  },
  {
    id: "payment-pending",
    category: "Payments and Billing",
    question: "My payment is pending — what now?",
    answer: "Pending payments are confirmed automatically once the payment provider finishes processing. Your account activates without you doing anything.",
    content: <p>{PLATFORM_FEES_LIVE ? "Some payments take a few minutes to confirm. Your account activates automatically once the payment provider confirms it — you don't need to pay again. If it is still pending after an hour, " : NOT_LIVE}{PLATFORM_FEES_LIVE && contact("PAYMENT")}{PLATFORM_FEES_LIVE && "."}</p>,
  },
  {
    id: "duplicate-payment",
    category: "Payments and Billing",
    question: "I was charged twice",
    answer: "Only one platform fee can be applied to an account. A duplicate payment is refunded automatically.",
    content: <p>{PLATFORM_FEES_LIVE ? "Only one platform fee can ever be applied to an account; a duplicate payment is refunded automatically to your original payment method. If you don't see the refund within 7 working days, " : NOT_LIVE}{PLATFORM_FEES_LIVE && contact("PAYMENT")}{PLATFORM_FEES_LIVE && "."}</p>,
  },
  {
    id: "receipts",
    category: "Payments and Billing",
    question: "How do I get a receipt?",
    answer: "Every payment has a receipt in Payment History that you can print or save as PDF.",
    content: <p>{PLATFORM_FEES_LIVE ? "Open Payment History and select Receipt next to a payment. Use Print / Save as PDF to keep a copy." : NOT_LIVE}</p>,
  },
  {
    id: "refunds",
    category: "Payments and Billing",
    question: "How do I request a refund?",
    answer: `You can request a full refund within ${REFUND_WINDOW_DAYS} days of payment through the contact form. Paid access ends when the refund is processed.`,
    content: (
      <p>
        You can request a full refund within <strong>{REFUND_WINDOW_DAYS} days</strong> of payment by choosing &ldquo;Payment problems&rdquo; on the{" "}
        {contact("PAYMENT", "contact form")}. When the refund is processed your account returns to unpaid status. See the{" "}
        <Link href="/terms#refunds">refund terms</Link>.{!PLATFORM_FEES_LIVE && " (This applies once platform fees are live.)"}
      </p>
    ),
  },

  // ---------------- Account and Security ----------------
  {
    id: "reset-password",
    category: "Account and Security",
    question: "How do I reset my password?",
    answer: "Select Forgot Password on the sign-in page and enter your email. We send a link that works once and expires after 1 hour.",
    content: <p>On the sign-in page select <Link href="/forgot-password">Forgot Password</Link> and enter your email. If an account exists, we email a link that works once and expires after 1 hour. Setting a new password signs you out of all devices. Accounts that use Google sign-in don&apos;t have a NextHire password.</p>,
    related: ["login-issues"],
  },
  {
    id: "login-issues",
    category: "Account and Security",
    question: "I can't sign in",
    answer: "Check you chose the right login (candidate or recruiter) and email. After 5 failed attempts sign-in is paused for 15 minutes. Reset your password or contact support.",
    content: (
      <ul>
        <li>Check the email address and that you chose <strong>Candidate</strong> or <strong>Recruiter</strong> login correctly.</li>
        <li>If you registered with Google, use <strong>Continue with Google</strong>.</li>
        <li>After 5 failed attempts, sign-in for that email is paused for 15 minutes.</li>
        <li>Still stuck? <Link href="/forgot-password">Reset your password</Link> or {contact("ACCOUNT")}.</li>
      </ul>
    ),
  },
  {
    id: "account-verification",
    category: "Account and Security",
    question: "Why does my account say verification is required?",
    answer: "New accounts are reviewed by the NextHire team before job seekers can apply or recruiters can post jobs.",
    content: <p>New accounts are reviewed by the NextHire team. Until then some actions — applying for jobs or posting jobs — are blocked. If it&apos;s been more than a few days, {contact("ACCOUNT")}.</p>,
    related: ["verify-account"],
  },
  {
    id: "suspension",
    category: "Account and Security",
    question: "My account was suspended",
    answer: "Accounts can be suspended for breaking the Terms of Service. Contact support if you think this is a mistake.",
    content: <p>Accounts may be suspended for breaking the <Link href="/terms">Terms of Service</Link> — for example, fake job listings or misuse of candidate data. If you think this is a mistake, {contact("ACCOUNT")} with details.</p>,
  },
  {
    id: "delete-account",
    category: "Account and Security",
    question: "How do I delete my account?",
    answer: "Go to Settings, Data Privacy & Deletion, and select Request account deletion, or use the contact form with the Account issues category. Our team processes the request.",
    content: <p>Go to <strong>Settings → Data Privacy &amp; Deletion</strong> and select <strong>Request account deletion</strong>, or use the {contact("ACCOUNT", "contact form")} and choose &ldquo;Account issues&rdquo;. Our team will confirm your identity and delete your account. Self-service deletion isn&apos;t available yet.</p>,
  },
  {
    id: "security-concern",
    category: "Account and Security",
    question: "How do I report a security concern or a suspicious job?",
    answer: "Use the contact form with the Security concerns category. Never share your password; NextHire will never ask for it.",
    content: <p>Use the {contact("SECURITY", "contact form")} with &ldquo;Security concerns&rdquo;. Report jobs that ask you for money, or messages asking for passwords or bank details. NextHire will never ask for your password.</p>,
  },
];
