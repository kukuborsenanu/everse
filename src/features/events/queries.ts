import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { normaliseEventCode } from "./event-code";

export type EventPreview = {
  id: string;
  code: string;
  name: string;
  description: string;
  venue: string;
  starts_at: string | null;
  ends_at: string | null;
  timezone: string;
  access_mode: "open" | "approval" | "guest_list";
  status: "published" | "live";
  cover_path: string | null;
};

/** Public preview by code (works signed out). Null when unknown or not open. */
export async function getEventPreview(rawCode: string): Promise<EventPreview | null> {
  const code = normaliseEventCode(rawCode);
  if (!code) return null;
  const supabase = await createSupabaseServerClient();
  if (!supabase) return null;
  const { data } = await supabase.rpc("event_preview", { p_code: code });
  return (data?.[0] as EventPreview | undefined) ?? null;
}

/** Format an event time in the event's own time zone (GMT for Ghana). */
export function formatEventTime(iso: string | null, timeZone: string) {
  if (!iso) return null;
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone,
    timeZoneName: "short",
  }).format(new Date(iso));
}
