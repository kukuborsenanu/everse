import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";

export default function EventNotFound() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-4 px-5">
      <h1 className="font-display text-2xl font-semibold tracking-wide">Event not found</h1>
      <p className="text-ink-muted">
        This code doesn&rsquo;t match an event that&rsquo;s open right now. Check the code on the screen or poster.
      </p>
      <Link href="/join" className={buttonClasses("secondary")}>
        Enter a code
      </Link>
    </main>
  );
}
