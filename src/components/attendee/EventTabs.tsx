import Link from "next/link";

const tabs = [
  { key: "home", label: "Now", href: (id: string) => `/app/events/${id}` },
  { key: "people", label: "People", href: (id: string) => `/app/events/${id}/people` },
] as const;

export function EventTabs({ eventId, active }: { eventId: string; active: (typeof tabs)[number]["key"] }) {
  return (
    <nav className="mt-4 flex gap-6 border-b border-line text-sm" aria-label="Event sections">
      {tabs.map((t) => (
        <Link
          key={t.key}
          href={t.href(eventId)}
          aria-current={active === t.key ? "page" : undefined}
          className={`-mb-px border-b-2 pb-2 ${active === t.key ? "border-accent text-ink" : "border-transparent text-ink-muted hover:text-ink"}`}
        >
          {t.label}
        </Link>
      ))}
    </nav>
  );
}
