import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Connections" };

type Contact = { user_id: string; email: string | null; phone: string | null; links: Record<string, string> };
type Profile = { id: string; display_name: string; headline: string };

/** Connections last beyond the event. Contact details come from RLS-protected profile_contacts. */
export default async function ConnectionsPage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/signin");
  const { data: auth } = await supabase.auth.getClaims();
  const me = auth?.claims?.sub as string | undefined;
  if (!me) redirect("/signin");

  const { data: rows } = await supabase
    .from("connections")
    .select("requester_id, addressee_id, responded_at, events(name)")
    .eq("status", "accepted")
    .order("responded_at", { ascending: false });

  const otherIds = (rows ?? []).map((r) => (r.requester_id === me ? r.addressee_id : r.requester_id));
  const [{ data: profiles }, { data: contacts }] = otherIds.length
    ? await Promise.all([
        supabase.from("profiles").select("id, display_name, headline").in("id", otherIds),
        supabase.from("profile_contacts").select("user_id, email, phone, links").in("user_id", otherIds),
      ])
    : [{ data: [] as Profile[] }, { data: [] as Contact[] }];

  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-2xl font-semibold tracking-wide">Connections</h1>
      {otherIds.length ? (
        <ul className="flex flex-col gap-3">
          {(rows ?? []).map((r, idx) => {
            const otherId = otherIds[idx];
            const p = (profiles as Profile[] | null)?.find((x) => x.id === otherId);
            const c = (contacts as Contact[] | null)?.find((x) => x.user_id === otherId);
            const event = r.events as unknown as { name: string } | null;
            return (
              <li key={otherId} className="border border-line bg-raised p-4">
                <p className="font-medium">{p?.display_name ?? "Connection"}</p>
                {p?.headline ? <p className="text-sm text-ink-muted">{p.headline}</p> : null}
                {event?.name ? <p className="mt-1 text-xs text-ink-muted">Met at {event.name}</p> : null}
                <dl className="mt-3 flex flex-col gap-1 text-sm">
                  {c?.email ? (
                    <div className="flex gap-2">
                      <dt className="w-16 text-ink-muted">Email</dt>
                      <dd>
                        <a className="text-accent-text hover:underline" href={`mailto:${c.email}`}>
                          {c.email}
                        </a>
                      </dd>
                    </div>
                  ) : null}
                  {c?.phone ? (
                    <div className="flex gap-2">
                      <dt className="w-16 text-ink-muted">Phone</dt>
                      <dd>
                        <a className="text-accent-text hover:underline" href={`tel:${c.phone}`}>
                          {c.phone}
                        </a>
                      </dd>
                    </div>
                  ) : null}
                  {Object.entries(c?.links ?? {}).map(([k, v]) =>
                    typeof v === "string" && /^https:\/\//.test(v) ? (
                      <div key={k} className="flex gap-2">
                        <dt className="w-16 capitalize text-ink-muted">{k}</dt>
                        <dd className="min-w-0 truncate">
                          <a className="text-accent-text hover:underline" href={v} target="_blank" rel="noopener noreferrer nofollow">
                            {v.replace(/^https:\/\/(www\.)?/, "")}
                          </a>
                        </dd>
                      </div>
                    ) : null,
                  )}
                  {!c?.email && !c?.phone && !Object.keys(c?.links ?? {}).length ? (
                    <p className="text-ink-muted">No contact details shared yet.</p>
                  ) : null}
                </dl>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-ink-muted">When someone accepts your request, or you accept theirs, they&rsquo;ll appear here and stay after the event.</p>
      )}
    </div>
  );
}
