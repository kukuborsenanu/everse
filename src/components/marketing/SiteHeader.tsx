import Link from "next/link";
import { TempWordmark } from "@/components/brand/TempWordmark";
import { buttonClasses } from "@/components/ui/Button";

export function SiteHeader() {
  return (
    <header className="relative z-10 flex items-center justify-between px-5 py-5 sm:px-10">
      <Link href="/" aria-label="Everse home">
        <TempWordmark />
      </Link>
      <nav className="flex items-center gap-2 sm:gap-4">
        <Link href="/signin" className="px-2 text-sm text-ink-muted hover:text-ink">
          Sign in
        </Link>
        <Link href="/join" className={buttonClasses("secondary", "hidden sm:inline-flex")}>
          Join an event
        </Link>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-line px-5 py-8 text-sm text-ink-muted sm:px-10">
      <div className="flex flex-col justify-between gap-4 sm:flex-row">
        <p>Everse is an experimental pilot. Working name; not a final brand.</p>
        <nav className="flex gap-5">
          <Link href="/privacy" className="hover:text-ink">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-ink">
            Terms
          </Link>
        </nav>
      </div>
    </footer>
  );
}
