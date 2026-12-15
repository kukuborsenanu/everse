import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { EventTabs } from "@/components/attendee/EventTabs";
import { LiveBadge } from "@/components/ui/LiveBadge";
import { updateMyVisibility } from "@/features/events/member-actions";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Event" };

/**
 * Event home. Pilot milestone 1 shows the confirmation and your privacy
 * choices; discovery, live polls and Spotlight arrive in the next builds.
 */
export default async function EventHome({ params }: PageProps<"/app/events/[id]">) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/signin");
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub as string | undefined;
  if (!userId) redirect("/signin");

  const [{ data: event }, { data: me }] = await Promise.all([
    supabase.from("events").select("id, name, venue, status").eq("id", id).maybeSingle(),
    supabase.from("event_members").select("role, status, visibility, open_to_spotlight").eq("event_id", id).eq("user_id", userId).maybeSingle(),
  ]);
  if (!event || !me) notFound();

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        {event.status === "live" ? <LiveBadge>Live now</LiveBadge> : null}
        <h1 className="font-display text-2xl font-semibold tracking-wide">{event.name}</h1>
        {event.venue ? <p className="text-sm text-ink-muted">{event.venue}</p> : null}
        <EventTabs eventId={event.id} active="home" />
      </div>

      {me.status === "pending" ? (
        <p className="border border-warning/50 p-4 text-sm text-warning">The organiser will approve your request to join shortly.</p>
      ) : (
        <p className="border border-success/40 p-4 text-sm text-success">You&rsquo;re in. Live activities will appear here.</p>
      )}

      <section className="flex flex-col gap-px border border-line bg-line text-sm" aria-label="Your privacy at this event">
        <div className="flex items-center justify-between gap-4 bg-canvas p-4">
          <div>
            <p className="text-ink-muted">Visible to</p>
            <p>{me.visibility === "attendees" ? "Attendees at this event" : "Organisers only"}</p>
          </div>
          <form action={updateMyVisibility.bind(null, event.id, me.visibility === "attendees" ? "hidden" : "attendees", false)}>
            <button className="text-accent-text hover:underline">{me.visibility === "attendees" ? "Hide me" : "Let people find me"}</button>
          </form>
        </div>
        <div className="flex items-center justify-between gap-4 bg-canvas p-4">
          <div>
            <p className="text-ink-muted">Spotlight</p>
            <p>{me.open_to_spotlight ? "Open (you'll be asked first)" : "Off"}</p>
          </div>
          {me.visibility === "attendees" ? (
            <form action={updateMyVisibility.bind(null, event.id, "attendees", !me.open_to_spotlight)}>
              <button className="text-accent-text hover:underline">{me.open_to_spotlight ? "Turn off" : "Turn on"}</button>
            </form>
          ) : null}
        </div>
      </section>
    </div>
  );
}
