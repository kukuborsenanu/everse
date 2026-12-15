import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your events" };

export default async function AppHome() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/signin");
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub as string | undefined;
  if (!userId) redirect("/signin");

  const { data: memberships } = await supabase
    .from("event_members")
    .select("role, status, events(id, name, venue, starts_at, status)")
    .eq("user_id", userId)
    .order("joined_at", { ascending: false });

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-2xl font-semibold tracking-wide">Your events</h1>
      {memberships?.length ? (
        <ul className="flex flex-col gap-3">
          {memberships.map((m) => {
            const e = m.events as unknown as { id: string; name: string; venue: string; status: string } | null;
            if (!e) return null;
            return (
              <li key={e.id}>
                <Link href={`/app/events/${e.id}`} className="block border border-line bg-raised p-4 hover:border-accent-text">
                  <span className="block font-medium">{e.name}</span>
                  <span className="text-sm text-ink-muted">
                    {[e.venue, m.role !== "attendee" ? m.role.toUpperCase() : null, m.status === "pending" ? "Awaiting approval" : null]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-ink-muted">You haven&rsquo;t joined any events yet. Scan an event&rsquo;s QR code at the venue to get started.</p>
      )}
      <Link href="/join" className={buttonClasses("secondary")}>
        Enter an event code
      </Link>
    </div>
  );
}
