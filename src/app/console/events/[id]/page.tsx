import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import QRCode from "qrcode";
import { Button } from "@/components/ui/Button";
import { setEventStatus } from "@/features/events/console-actions";
import { siteUrl } from "@/lib/env";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Event" };

const nextStatus: Record<string, { status: string; label: string } | undefined> = {
  draft: { status: "published", label: "Open for joining" },
  published: { status: "live", label: "Go live" },
  live: { status: "ended", label: "End event" },
};

export default async function ConsoleEvent({ params }: PageProps<"/console/events/[id]">) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/signin");

  const [{ data: event }, { data: counts }] = await Promise.all([
    supabase.from("events").select("id, name, code, status, venue, starts_at").eq("id", id).maybeSingle(),
    supabase.rpc("event_counts", { p_event_id: id }),
  ]);
  if (!event) notFound();

  const joinUrl = `${siteUrl()}/e/${event.code}`;
  const qrSvg = await QRCode.toString(joinUrl, {
    type: "svg",
    margin: 1,
    errorCorrectionLevel: "M",
    color: { dark: "#080B14", light: "#F5F7FF" },
  });
  const advance = nextStatus[event.status];
  const joined = Number(counts?.[0]?.joined ?? 0);

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-ink-muted">{event.status}</p>
          <h1 className="mt-1 font-display text-2xl font-semibold tracking-wide">{event.name}</h1>
          {event.venue ? <p className="text-sm text-ink-muted">{event.venue}</p> : null}
        </div>
        {advance ? (
          <form action={setEventStatus.bind(null, event.id, advance.status)}>
            <Button type="submit" variant={advance.status === "ended" ? "danger" : "primary"}>
              {advance.label}
            </Button>
          </form>
        ) : null}
      </div>

      <div className="grid gap-6 md:grid-cols-[auto_1fr]">
        <div className="flex flex-col items-center gap-3 border border-line bg-raised p-5">
          <div className="size-48 bg-ink p-2" dangerouslySetInnerHTML={{ __html: qrSvg }} aria-label={`QR code for ${joinUrl}`} role="img" />
          <p className="font-mono text-lg tracking-[0.3em]">{event.code}</p>
          <a
            download={`everse-${event.code}-qr.svg`}
            href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(qrSvg)}`}
            className="text-sm text-accent-text hover:underline"
          >
            Download QR (SVG)
          </a>
        </div>
        <div className="grid content-start gap-px border border-line bg-line sm:grid-cols-2">
          <div className="bg-canvas p-5">
            <p className="text-sm text-ink-muted">Attendees joined</p>
            <p className="mt-2 font-display text-4xl font-semibold tabular-nums">{joined}</p>
          </div>
          <div className="bg-canvas p-5">
            <p className="text-sm text-ink-muted">Join link</p>
            <p className="mt-2 break-all font-mono text-sm">{joinUrl}</p>
          </div>
          {event.status === "draft" ? (
            <p className="bg-canvas p-5 text-sm text-warning sm:col-span-2">
              Attendees can&rsquo;t join a draft. Choose &ldquo;Open for joining&rdquo; when you&rsquo;re ready.
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
