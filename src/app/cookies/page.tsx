import Link from "next/link";
import { ContentPage } from "@/components/content/ContentPage";
import { LegalDocument, LegalSection } from "@/components/content/LegalDocument";

const sections: LegalSection[] = [
  {
    id: "what",
    title: "What we use",
    body: (
      <>
        <p>NextHire uses only what is needed to run the website. We do not use advertising cookies or third-party analytics.</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm min-w-[520px]">
            <thead className="text-xs uppercase text-on-surface-variant">
              <tr><th className="py-2 pr-4">Name / type</th><th className="py-2 pr-4">Purpose</th><th className="py-2">Duration</th></tr>
            </thead>
            <tbody className="[&_td]:py-2 [&_td]:pr-4 [&_tr]:border-t [&_tr]:border-outline-variant/20">
              <tr><td><code>nexthire_auth_session</code> (cookie, HttpOnly)</td><td>Keeps you signed in securely</td><td>Up to 7 days, or until you sign out</td></tr>
              <tr><td>Local storage: account summary</td><td>Remembers your name and account type between pages</td><td>Until you sign out</td></tr>
              <tr><td>Google sign-in storage (Firebase)</td><td>Only if you sign in with Google</td><td>Set by Google</td></tr>
            </tbody>
          </table>
        </div>
      </>
    ),
  },
  {
    id: "third-party",
    title: "Third-party requests",
    body: <p>Your browser loads fonts from Google Fonts, which receives your IP address. Company logos and images may be loaded from the image hosts those companies use.</p>,
  },
  {
    id: "choices",
    title: "Your choices",
    body: <p>Because these items are essential to sign-in, there is no setting to turn them off. You can clear them at any time in your browser settings; you will then be signed out. Read more in our <Link href="/privacy">Privacy Policy</Link>.</p>,
  },
];

export default function CookiesPage() {
  return (
    <ContentPage eyebrow="Legal" title="Cookie Policy" intro="The cookies and browser storage NextHire uses, and why.">
      <LegalDocument sections={sections} />
    </ContentPage>
  );
}
