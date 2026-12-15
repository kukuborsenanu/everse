import type { Metadata } from "next";
import { CodeEntryForm } from "@/components/attendee/CodeEntryForm";

export const metadata: Metadata = { title: "Join an event" };

/** Fallback when a QR scan fails: type the 6-character code instead. */
export default function JoinPage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-wide">Join an event</h1>
        <p className="mt-2 text-sm text-ink-muted">Scan the QR code at the venue, or type the event code.</p>
      </div>
      <CodeEntryForm />
    </div>
  );
}
