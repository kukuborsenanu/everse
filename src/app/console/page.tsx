import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CreateEventForm } from "@/components/console/CreateEventForm";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Console" };

export default async function ConsoleHome() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/signin");
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub as string | undefined;
  if (!userId) redirect("/signin?intent=host");

  const { data: hosted } = await supabase
    .from("event_members")
    .select("role, events(id, name, code, status, venue)")
    .eq("user_id", userId)
    .in("role", ["owner", "organiser", "mc"])
    .order("joined_at", { ascending: false });

  return (
    <div className="flex flex-col gap-10">
      <section className="flex flex-col gap-4">
        <h1 className="font-display text-2xl font-semibold tracking-wide">Events you run</h1>
        {hosted?.length ? (
          <table className="w-full border border-line text-sm">
            <thead className="bg-raised text-left text-ink-muted">
              <tr>
                <th className="p-3 font-medium">Event</th>
                <th className="p-3 font-medium">Code</th>
                <th className="p-3 font-medium">Status</th>
                <th className="p-3 font-medium">Your role</th>
              </tr>
            </thead>
            <tbody>
              {hosted.map((m) => {
                const e = m.events as unknown as { id: string; name: string; code: string; status: string } | null;
                if (!e) return null;
                return (
                  <tr key={e.id} className="border-t border-line">
                    <td className="p-3">
                      <Link href={`/console/events/${e.id}`} className="text-accent-text hover:underline">
                        {e.name}
                      </Link>
                    </td>
                    <td className="p-3 font-mono">{e.code}</td>
                    <td className="p-3 capitalize">{e.status}</td>
                    <td className="p-3 uppercase text-ink-muted">{m.role}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        ) : (
          <p className="text-ink-muted">No events yet. Create your first one below.</p>
        )}
      </section>

      <section className="chamfer flex flex-col gap-4 border border-line bg-raised p-6">
        <h2 className="text-lg font-semibold">Create an event</h2>
        <CreateEventForm />
      </section>
    </div>
  );
}
