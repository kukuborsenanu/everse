import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { EventTabs } from "@/components/attendee/EventTabs";
import { PersonCard, type ConnectionState } from "@/components/attendee/PersonCard";
import { rankPeople, reasonToConnect, type Person } from "@/features/discovery/rank";
import { INTEREST_OPTIONS } from "@/features/profiles/profile-schema";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "People" };

type Row = {
  user_id: string;
  checked_in_at: string | null;
  profiles: { display_name: string; headline: string; interests: string[]; avatar_path: string | null } | null;
};

/** Discovery: only people who chose to be found at this event (RLS enforces it). */
export default async function PeoplePage({ params, searchParams }: PageProps<"/app/events/[id]/people">) {
  const { id } = await params;
  const sp = await searchParams;
  const filter = typeof sp.interest === "string" && (INTEREST_OPTIONS as readonly string[]).includes(sp.interest) ? sp.interest : undefined;

  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/signin");
  const { data: auth } = await supabase.auth.getClaims();
  const me = auth?.claims?.sub as string | undefined;
  if (!me) redirect("/signin");

  const [{ data: event }, { data: myProfile }, { data: members }, { data: connections }, { data: myMembership }] = await Promise.all([
    supabase.from("events").select("id, name").eq("id", id).maybeSingle(),
    supabase.from("profiles").select("interests").eq("id", me).single(),
    supabase
      .from("event_members")
      .select("user_id, checked_in_at, profiles(display_name, headline, interests, avatar_path)")
      .eq("event_id", id)
      .eq("role", "attendee")
      .eq("status", "active")
      .neq("user_id", me)
      .limit(500),
    supabase.from("connections").select("requester_id, addressee_id, status"),
    supabase.from("event_members").select("visibility").eq("event_id", id).eq("user_id", me).maybeSingle(),
  ]);
  if (!event || !myMembership) notFound();

  const people: Person[] = ((members ?? []) as unknown as Row[])
    .filter((m) => m.profiles)
    .map((m) => ({
      user_id: m.user_id,
      checked_in_at: m.checked_in_at,
      display_name: m.profiles!.display_name || "Attendee",
      headline: m.profiles!.headline,
      interests: m.profiles!.interests,
      avatar_path: m.profiles!.avatar_path,
    }));
  const ranked = rankPeople(myProfile?.interests ?? [], people, filter);

  const stateFor = (userId: string): ConnectionState => {
    const c = connections?.find((x) => x.requester_id === userId || x.addressee_id === userId);
    if (!c || c.status === "declined") return "none";
    if (c.status === "accepted") return "connected";
    return c.requester_id === me ? "sent" : "received";
  };

  return (
    <div className="flex flex-col gap-5">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-wide">{event.name}</h1>
        <EventTabs eventId={id} active="people" />
      </div>

      {myMembership.visibility === "hidden" ? (
        <p className="border border-line p-3 text-sm text-ink-muted">
          You&rsquo;re hidden at this event, so others can&rsquo;t find you.{" "}
          <Link href={`/app/events/${id}`} className="text-accent-text hover:underline">
            Change this
          </Link>
        </p>
      ) : null}

      <nav aria-label="Filter by interest" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
        <Link
          href={`/app/events/${id}/people`}
          className={`shrink-0 rounded-md border px-3 py-1.5 text-sm ${!filter ? "border-accent-text text-ink" : "border-line text-ink-muted"}`}
        >
          Everyone
        </Link>
        {INTEREST_OPTIONS.map((i) => (
          <Link
            key={i}
            href={`/app/events/${id}/people?interest=${encodeURIComponent(i)}`}
            className={`shrink-0 rounded-md border px-3 py-1.5 text-sm ${filter === i ? "border-accent-text text-ink" : "border-line text-ink-muted"}`}
          >
            {i}
          </Link>
        ))}
      </nav>

      {ranked.length ? (
        <ul className="flex flex-col gap-3">
          {ranked.map((p) => (
            <PersonCard
              key={p.user_id}
              eventId={id}
              person={{ ...p, here: Boolean(p.checked_in_at) }}
              reason={reasonToConnect(p.shared)}
              connection={stateFor(p.user_id)}
            />
          ))}
        </ul>
      ) : (
        <p className="text-ink-muted">
          {filter ? `Nobody here has picked ${filter} yet.` : "Nobody else is discoverable yet. Check back as people arrive."}
        </p>
      )}
    </div>
  );
}
