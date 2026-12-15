import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/marketing/SiteHeader";

export const metadata: Metadata = { title: "Privacy notice" };

/**
 * DRAFT pilot privacy notice. Must be reviewed against Ghana's Data
 * Protection Act, 2012 (Act 843) before the pilot event.
 */
export default function PrivacyPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-10 sm:px-10 [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_li]:mt-2 [&_p]:mt-3 [&_p]:text-ink-muted [&_ul]:list-disc [&_ul]:pl-5 [&_ul]:text-ink-muted">
        <p className="font-mono text-xs uppercase tracking-widest text-warning">Draft for the pilot · pending legal review</p>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-wide">Privacy notice</h1>
        <p>Everse is an experimental pilot. This notice explains, in plain language, what we collect and why.</p>

        <h2>What we collect</h2>
        <ul>
          <li>Your email address, to sign you in.</li>
          <li>The profile you choose to add: name, headline, interests and an optional photo.</li>
          <li>Contact details you choose to share with accepted connections.</li>
          <li>What you do at an event: joining, check-in, poll and quiz answers, connection requests.</li>
        </ul>

        <h2>Who sees it</h2>
        <ul>
          <li>Joining an event never puts you on the big screen.</li>
          <li>You choose, for each event, whether other attendees can find you.</li>
          <li>Contact details are shared only with people whose connection you accept.</li>
          <li>The Spotlight only shows you after you accept on your own phone, and only the details you pick.</li>
          <li>Organisers see who joined their event, so they can run check-in.</li>
        </ul>

        <h2>How long we keep it</h2>
        <p>
          Event activity is kept for up to 12 months and then anonymised. Your account and connections stay until you
          delete them. You can ask us to export or delete your data at any time.
        </p>

        <h2>Contact</h2>
        <p>Questions about your data: contact the pilot team (contact address to be added before the event).</p>
      </main>
      <SiteFooter />
    </div>
  );
}
