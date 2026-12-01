/** Support form options, shared by the contact page and the support API. */
export const SUPPORT_CATEGORIES = [
  { value: "ACCOUNT", label: "Account issues" },
  { value: "JOBSEEKER", label: "Jobseeker assistance" },
  { value: "RECRUITER", label: "Recruiter assistance" },
  { value: "PAYMENT", label: "Payment problems" },
  { value: "APPLICATION", label: "Job application issues" },
  { value: "TECHNICAL", label: "Technical problems" },
  { value: "SECURITY", label: "Security concerns" },
  { value: "GENERAL", label: "General inquiries" },
] as const;

export const ACCOUNT_TYPES = [
  { value: "JOB_SEEKER", label: "Jobseeker" },
  { value: "RECRUITER", label: "Recruiter" },
  { value: "NONE", label: "I don't have an account" },
] as const;

export type SupportCategory = (typeof SUPPORT_CATEGORIES)[number]["value"];
