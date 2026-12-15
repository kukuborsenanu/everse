import type { Metadata } from "next";
import { SiteFooter, SiteHeader } from "@/components/marketing/SiteHeader";

export const metadata: Metadata = { title: "Terms" };

/** DRAFT pilot terms. Placeholder until reviewed. */
export default function TermsPage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <SiteHeader />
      <main className="mx-auto w-full max-w-2xl flex-1 px-5 py-10 sm:px-10 [&_p]:mt-3 [&_p]:text-ink-muted">
        <p className="font-mono text-xs uppercase tracking-widest text-warning">Draft for the pilot · pending legal review</p>
        <h1 className="mt-3 font-display text-3xl font-semibold tracking-wide">Terms of use</h1>
        <p>Everse is an experimental service offered free of charge during the pilot, as is and without guarantees.</p>
        <p>Be respectful. Harassment, spam and impersonation are not allowed. You can report or block anyone, and organisers may remove people from their event.</p>
        <p>Full terms will be published before the platform leaves its pilot phase.</p>
      </main>
      <SiteFooter />
    </div>
  );
}
