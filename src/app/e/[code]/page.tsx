import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { TempWordmark } from "@/components/brand/TempWordmark";
import { JoinEventForm } from "@/components/attendee/JoinEventForm";
import { buttonClasses } from "@/components/ui/Button";
import { LiveBadge } from "@/components/ui/LiveBadge";
import { formatEventTime, getEventPreview } from "@/features/events/queries";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Join event" };

/** QR landing page: the most important flow in the product. */
export default async function EventJoinPage({ params }: PageProps<"/e/[code]">) {
  const { code } = await params;
  const event = await getEventPreview(code);
  if (!event) notFound();

  const supabase = await createSupabaseServerClient();
  const { data: auth } = (await supabase?.auth.getClaims()) ?? { data: null };
  const userId = auth?.claims?.sub as string | undefined;

  let profile: { display_name: string; headline: string; interests: string[] } | null = null;
  if (userId && supabase) {
    const { data: membership } = await supabase
      .from("event_members")
      .select("status")
      .eq("event_id", event.id)
      .eq("user_id", userId)
      .maybeSingle();
    if (membership?.status === "active") redirect(`/app/events/${event.id}`);

    const { data } = await supabase.from("profiles").select("display_name, headline, interests, onboarded_at").eq("id", userId).single();
    if (data && !data.onboarded_at) redirect(`/welcome?next=${encodeURIComponent(`/e/${event.code}`)}`);
    profile = data;
  }

  const when = formatEventTime(event.starts_at, event.timezone);

  return (
    <div className="signal-grid flex min-h-dvh flex-col">
      <header className="px-5 py-5">
        <TempWordmark />
      </header>
      <main className="mx-auto flex w-full max-w-md flex-1 flex-col gap-6 px-5 pb-12">
        <div className="flex flex-col gap-3">
          {event.status === "live" ? <LiveBadge>Happening now</LiveBadge> : null}
          <h1 className="font-display text-3xl font-semibold leading-tight tracking-wide">{event.name}</h1>
          <p className="text-sm text-ink-muted">{[when, event.venue].filter(Boolean).join(" · ")}</p>
          {event.description ? <p className="text-ink-muted">{event.description}</p> : null}
        </div>

        <div className="chamfer border border-line bg-raised p-5">
          {profile ? (
            <JoinEventForm code={event.code} preview={{ name: profile.display_name, headline: profile.headline, interests: profile.interests }} />
          ) : (
            <div className="flex flex-col gap-4">
              <p className="text-sm text-ink-muted">Sign in with your email or Google to join. It takes about 30 seconds.</p>
              <Link
                href={`/signin?intent=attend&next=${encodeURIComponent(`/e/${event.code}`)}`}
                className={buttonClasses("primary")}
              >
                Join this event
              </Link>
            </div>
          )}
        </div>
        <p className="text-center font-mono text-xs text-ink-muted">Event code {event.code}</p>
      </main>
    </div>
  );
}
