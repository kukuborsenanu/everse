import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { respondConnection } from "@/features/connections/actions";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Inbox" };

type Incoming = {
  id: string;
  note: string;
  created_at: string;
  requester: { display_name: string; headline: string } | null;
  events: { name: string } | null;
};

export default async function InboxPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/signin");
  const { data: auth } = await supabase.auth.getClaims();
  const me = auth?.claims?.sub as string | undefined;
  if (!me) redirect("/signin");

  const { data } = await supabase
    .from("connections")
    .select("id, note, created_at, requester:profiles!connections_requester_id_fkey(display_name, headline), events(name)")
    .eq("addressee_id", me)
    .eq("status", "pending")
    .order("created_at", { ascending: false });
  const requests = (data ?? []) as unknown as Incoming[];

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-2xl font-semibold tracking-wide">Inbox</h1>
      {requests.length ? (
        <ul className="flex flex-col gap-3">
          {requests.map((r) => (
            <li key={r.id} className="border border-line bg-raised p-4">
              <p className="font-medium">{r.requester?.display_name ?? "Someone"}</p>
              {r.requester?.headline ? <p className="text-sm text-ink-muted">{r.requester.headline}</p> : null}
              {r.events?.name ? <p className="mt-1 text-xs text-ink-muted">At {r.events.name}</p> : null}
              {r.note ? <p className="mt-3 border-l-2 border-accent pl-3 text-sm">{r.note}</p> : null}
              <div className="mt-4 flex gap-2">
                <form action={respondConnection.bind(null, r.id, true)}>
                  <Button type="submit" className="min-h-9 px-4">
                    Accept
                  </Button>
                </form>
                <form action={respondConnection.bind(null, r.id, false)}>
                  <Button type="submit" variant="ghost" className="min-h-9">
                    Decline
                  </Button>
                </form>
              </div>
              <p className="mt-2 text-xs text-ink-muted">Accepting shares the contact details you chose in your profile.</p>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-ink-muted">No new requests.</p>
      )}
    </div>
  );
}
