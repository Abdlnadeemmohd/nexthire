/**
 * Platform fee policy shown on Pricing, FAQ, Help and Terms.
 * PLATFORM_FEES_LIVE is false until the one-time fee checkout is deployed.
 */
export const PLATFORM_FEES_LIVE = false;

export const REFUND_WINDOW_DAYS = 7;

/** Fee structure approved by the business (1 unit for job seekers, 2 for recruiters). */
export const PLANNED_FEES = [
  { country: "India", currency: "INR", jobSeeker: 1, recruiter: 2 },
  { country: "United States", currency: "USD", jobSeeker: 1, recruiter: 2 },
  { country: "Saudi Arabia", currency: "SAR", jobSeeker: 1, recruiter: 2 },
  { country: "United Arab Emirates", currency: "AED", jobSeeker: 1, recruiter: 2 },
  { country: "United Kingdom", currency: "GBP", jobSeeker: 1, recruiter: 2 },
  { country: "Canada", currency: "CAD", jobSeeker: 1, recruiter: 2 },
  { country: "Australia", currency: "AUD", jobSeeker: 1, recruiter: 2 },
] as const;
