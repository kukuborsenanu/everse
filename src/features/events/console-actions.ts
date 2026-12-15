"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type CreateEventState = { error?: string };

const createSchema = z.object({
  name: z.string().trim().min(2, "Give the event a name").max(120),
  venue: z.string().trim().max(200).default(""),
  starts_at: z.string().optional(),
});

/** Create an event as a draft; the creator becomes its owner. */
export async function createEvent(_prev: CreateEventState, form: FormData): Promise<CreateEventState> {
  const parsed = createSchema.safeParse({
    name: form.get("name"),
    venue: form.get("venue") ?? "",
    starts_at: form.get("starts_at") || undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Not configured." };

  // datetime-local has no zone; pilot events run in Ghana (GMT, no DST).
  const startsAt = parsed.data.starts_at ? new Date(`${parsed.data.starts_at}:00Z`).toISOString() : null;

  const { data: id, error } = await supabase.rpc("create_event", {
    p_name: parsed.data.name,
    p_starts_at: startsAt,
    p_venue: parsed.data.venue,
  });
  if (error || !id) return { error: "We couldn't create the event. Try again." };
  redirect(`/console/events/${id}`);
}

const statusSchema = z.enum(["draft", "published", "live", "ended"]);

/** Move an event through draft → published → live → ended. */
export async function setEventStatus(eventId: string, status: string) {
  const next = statusSchema.parse(status);
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;
  await supabase.from("events").update({ status: next }).eq("id", eventId);
  revalidatePath(`/console/events/${eventId}`);
}
