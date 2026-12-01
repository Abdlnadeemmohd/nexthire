import { redirect } from "next/navigation";

/** Older notifications and emails linked here; the application page is its feedback view. */
export default function ApplicationRedirect({ params }: { params: { id: string } }) {
  redirect(`/applications/${encodeURIComponent(params.id)}/feedback`);
}
