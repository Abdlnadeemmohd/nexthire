/**
 * Business and legal details shown on public pages. Every value in [brackets] has NOT been
 * confirmed by the business and is displayed as a visible placeholder until it is filled in.
 */
export const SITE = {
  name: "NextHire",
  url: "https://www.nexthire.cloud",
  operatorName: "[Legal name of the operator — to be confirmed]",
  operatorAddress: "[Registered address — to be confirmed]",
  operatorRegistration: "[Company registration number, if any — to be confirmed]",
  governingLaw: "[Governing law and jurisdiction — to be confirmed]",
  grievanceOfficer: "[Grievance Officer name — to be confirmed]",
  grievanceEmail: "[Grievance / privacy contact email — to be confirmed]",
  legalLastUpdated: "1 December 2026",
  /** True until a lawyer has reviewed the legal pages and the placeholders above are filled in. */
  legalReviewPending: true,
} as const;

export function isPlaceholder(value: string): boolean {
  return value.startsWith("[");
}
