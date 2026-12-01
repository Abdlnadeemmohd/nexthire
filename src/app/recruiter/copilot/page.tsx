import { redirect } from "next/navigation";

/** The recruiter copilot now lives in the shared, role-aware workspace. */
export default function RecruiterCopilotPage() {
  redirect("/copilot");
}
