"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { normaliseEventCode } from "./event-code";

export type JoinState = { error?: string };

const joinSchema = z.object({
  code: z.string(),
  visibility: z.enum(["hidden", "attendees"]),
  open_to_spotlight: z.boolean(),
});

/** Join an event with the privacy choices made on the join page. */
export async function joinEvent(_prev: JoinState, form: FormData): Promise<JoinState> {
  const parsed = joinSchema.safeParse({
    code: String(form.get("code") ?? ""),
    visibility: form.get("visibility"),
    open_to_spotlight: form.get("open_to_spotlight") === "on",
  });
  const code = parsed.success ? normaliseEventCode(parsed.data.code) : null;
  if (!parsed.success || !code) return { error: "Something went wrong. Reload and try again." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Joining is not configured yet." };
  const { data: auth } = await supabase.auth.getClaims();
  if (!auth?.claims?.sub) redirect(`/signin?intent=attend&next=${encodeURIComponent(`/e/${code}`)}`);

  // Spotlight requires being discoverable; hidden attendees are never eligible.
  const openToSpotlight = parsed.data.visibility === "attendees" && parsed.data.open_to_spotlight;

  const { data: eventId, error } = await supabase.rpc("join_event", {
    p_code: code,
    p_visibility: parsed.data.visibility,
    p_open_to_spotlight: openToSpotlight,
  });
  if (error || !eventId) {
    return { error: error?.message.includes("event_not_found") ? "This event isn't open for joining." : "We couldn't join you. Try again." };
  }
  redirect(`/app/events/${eventId}`);
}

/** The "Join an event" page: turn a typed code into the event's join page. */
export async function goToEventCode(_prev: JoinState, form: FormData): Promise<JoinState> {
  const code = normaliseEventCode(String(form.get("code") ?? ""));
  if (!code) return { error: "Event codes are 6 letters and numbers, like AB3K9Q." };
  redirect(`/e/${code}`);
}
