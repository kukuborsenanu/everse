import Link from "next/link";
import { TempWordmark } from "@/components/brand/TempWordmark";

/** Organiser console shell: desktop-first, dense, calm. */
export default function ConsoleLayout({ children }: LayoutProps<"/console">) {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="flex items-center justify-between border-b border-line px-6 py-4">
        <div className="flex items-center gap-6">
          <Link href="/console" aria-label="Console home">
            <TempWordmark />
          </Link>
          <span className="font-mono text-xs uppercase tracking-widest text-ink-muted">Console</span>
        </div>
        <nav className="flex items-center gap-5 text-sm text-ink-muted">
          <Link href="/app" className="hover:text-ink">
            Attendee view
          </Link>
          <form action="/auth/signout" method="post">
            <button className="hover:text-ink">Sign out</button>
          </form>
        </nav>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-6 py-8">{children}</main>
    </div>
  );
}
