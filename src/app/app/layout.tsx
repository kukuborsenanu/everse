import Link from "next/link";
import { TempWordmark } from "@/components/brand/TempWordmark";

/** Attendee app shell: mobile-first. */
export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between border-b border-line px-5 py-4">
        <Link href="/app" aria-label="Your events">
          <TempWordmark />
        </Link>
        <form action="/auth/signout" method="post">
          <button className="text-sm text-ink-muted hover:text-ink">Sign out</button>
        </form>
      </header>
      <main className="mx-auto w-full max-w-md flex-1 px-5 py-6">{children}</main>
    </div>
  );
}
