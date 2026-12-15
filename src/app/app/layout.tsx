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
      <main className="mx-auto w-full max-w-md flex-1 px-5 py-6 pb-24">{children}</main>
      <nav
        aria-label="App"
        className="fixed inset-x-0 bottom-0 grid grid-cols-4 border-t border-line bg-raised text-center text-xs text-ink-muted"
      >
        {[
          ["/app", "Events"],
          ["/app/inbox", "Inbox"],
          ["/app/connections", "Connections"],
          ["/app/me", "Profile"],
        ].map(([href, label]) => (
          <Link key={href} href={href} className="py-3.5 hover:text-ink">
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
