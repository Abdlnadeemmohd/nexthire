import { redirect } from "next/navigation";

/** Older strategy suggestions and notifications linked to /recruiter/radar; the page is Talent Radar. */
export default function RadarRedirect() {
  redirect("/recruiter/talent-radar");
}
