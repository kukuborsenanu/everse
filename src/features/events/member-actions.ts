"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/** Change your own privacy at one event. Hidden always turns Spotlight off. */
export async function updateMyVisibility(eventId: string, visibility: string, openToSpotlight: boolean) {
  const id = z.string().uuid().parse(eventId);
  const vis = z.enum(["hidden", "attendees"]).parse(visibility);
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;
  const { data: auth } = await supabase.auth.getClaims();
  const me = auth?.claims?.sub as string | undefined;
  if (!me) return;
  await supabase
    .from("event_members")
    .update({ visibility: vis, open_to_spotlight: vis === "attendees" && openToSpotlight })
    .eq("event_id", id)
    .eq("user_id", me);
  revalidatePath(`/app/events/${id}`);
}
