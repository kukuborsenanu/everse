import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { LiveBadge } from "@/components/ui/LiveBadge";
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
      </div>

      {me.status === "pending" ? (
        <p className="border border-warning/50 p-4 text-sm text-warning">The organiser will approve your request to join shortly.</p>
      ) : (
        <p className="border border-success/40 p-4 text-sm text-success">You&rsquo;re in. Live activities will appear here.</p>
      )}

      <dl className="grid gap-px border border-line bg-line text-sm">
        <div className="flex justify-between bg-canvas p-4">
          <dt className="text-ink-muted">Visible to</dt>
          <dd>{me.visibility === "attendees" ? "Attendees at this event" : "Organisers only"}</dd>
        </div>
        <div className="flex justify-between bg-canvas p-4">
          <dt className="text-ink-muted">Spotlight</dt>
          <dd>{me.open_to_spotlight ? "Open (you'll be asked first)" : "Off"}</dd>
        </div>
      </dl>
    </div>
  );
}
