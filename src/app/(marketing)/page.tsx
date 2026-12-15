import Link from "next/link";
import { SignalField } from "@/components/marketing/SignalField";
import { SiteFooter, SiteHeader } from "@/components/marketing/SiteHeader";
import { buttonClasses } from "@/components/ui/Button";

const steps = [
  { n: "01", title: "Scan", body: "Scan the event's QR code. You're in within seconds, no app to install." },
  { n: "02", title: "Discover", body: "See who's here and who shares your interests, if they've chosen to be found." },
  { n: "03", title: "Take part", body: "Vote in live polls and quizzes and watch the room's answers appear on the big screen." },
  { n: "04", title: "Spotlight", body: "The MC may invite you on screen. You decide, on your own phone, what the room sees." },
];

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col">
      <div className="relative overflow-hidden">
        <div aria-hidden className="signal-grid fade-bottom absolute inset-0" />
        <SiteHeader />
        <section className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-20 pt-8 sm:px-10 lg:grid-cols-[1.05fr_1fr] lg:pt-16">
          <div className="flex flex-col gap-7">
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-accent-text">Live event intelligence</p>
            <h1 className="font-display text-4xl font-semibold leading-[1.1] tracking-wide sm:text-5xl lg:text-6xl">
              The live layer behind every room.
            </h1>
            <p className="max-w-xl text-lg text-ink-muted">
              Everse turns a crowd into a connected room. Attendees find the right people and take part in real time,
              while the big screen shows the room coming alive.
            </p>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Link href="/join" className={buttonClasses("primary")}>
                Join an event
              </Link>
              <Link href="/signin?intent=host" className={buttonClasses("secondary")}>
                Host an event
              </Link>
            </div>
          </div>
          <SignalField />
        </section>
      </div>

      <section className="mx-auto w-full max-w-6xl px-5 py-20 sm:px-10">
        <h2 className="font-display text-2xl font-semibold tracking-wide sm:text-3xl">How a room comes alive</h2>
        <ol className="mt-10 grid gap-px border border-line bg-line sm:grid-cols-2 lg:grid-cols-4">
          {steps.map((s) => (
            <li key={s.n} className="flex flex-col gap-3 bg-canvas p-6">
              <span className="font-mono text-xs text-live">{s.n}</span>
              <h3 className="text-lg font-semibold">{s.title}</h3>
              <p className="text-sm text-ink-muted">{s.body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto w-full max-w-6xl px-5 pb-24 sm:px-10">
        <div className="chamfer grid gap-6 border border-line bg-raised p-8 sm:grid-cols-[1fr_auto] sm:items-center">
          <div>
            <h2 className="text-xl font-semibold">Private by default</h2>
            <p className="mt-2 max-w-2xl text-sm text-ink-muted">
              Joining an event never puts you on screen. You choose whether other attendees can find you, contact
              details are shared only with people you accept, and nobody appears in the Spotlight without saying yes on
              their own phone.
            </p>
          </div>
          <Link href="/privacy" className={buttonClasses("ghost")}>
            How we handle your data
          </Link>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
