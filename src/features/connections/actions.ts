"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type ActionResult = { ok?: boolean; error?: string };

const uuid = z.string().uuid();

export async function requestConnection(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const parsed = z
    .object({ addressee: uuid, event_id: uuid, note: z.string().max(280).default("") })
    .safeParse({ addressee: form.get("addressee"), event_id: form.get("event_id"), note: form.get("note") ?? "" });
  if (!parsed.success) return { error: "Notes can be up to 280 characters." };

  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Not configured." };
  const { error } = await supabase.rpc("request_connection", {
    p_addressee: parsed.data.addressee,
    p_event_id: parsed.data.event_id,
    p_note: parsed.data.note.trim(),
  });
  if (error) {
    if (error.message.includes("rate_limited")) return { error: "You've sent a lot of requests. Try again in an hour." };
    if (error.code === "23505") return { error: "You're already connected or have a request open." };
    return { error: "We couldn't send that request." };
  }
  revalidatePath(`/app/events/${parsed.data.event_id}/people`);
  return { ok: true };
}

export async function respondConnection(connectionId: string, accept: boolean) {
  const id = uuid.parse(connectionId);
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;
  await supabase.rpc("respond_connection", { p_connection_id: id, p_accept: accept });
  revalidatePath("/app/inbox");
  revalidatePath("/app/connections");
}

/** Block hides both people from each other everywhere. */
export async function blockUser(targetId: string, returnTo: string) {
  const id = uuid.parse(targetId);
  const supabase = await createSupabaseServerClient();
  if (!supabase) return;
  const { data: auth } = await supabase.auth.getClaims();
  const me = auth?.claims?.sub as string | undefined;
  if (!me || me === id) return;
  await supabase.from("blocks").upsert({ blocker_id: me, blocked_id: id });
  revalidatePath(returnTo.startsWith("/") ? returnTo : "/app");
}

const reportSchema = z.object({
  target: uuid,
  event_id: uuid.optional(),
  reason: z.enum(["harassment", "spam", "impersonation", "inappropriate", "other"]),
  details: z.string().max(1000).default(""),
});

export async function reportUser(_prev: ActionResult, form: FormData): Promise<ActionResult> {
  const parsed = reportSchema.safeParse({
    target: form.get("target"),
    event_id: form.get("event_id") || undefined,
    reason: form.get("reason"),
    details: form.get("details") ?? "",
  });
  if (!parsed.success) return { error: "Choose a reason." };
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Not configured." };
  const { data: auth } = await supabase.auth.getClaims();
  const me = auth?.claims?.sub as string | undefined;
  if (!me) return { error: "Sign in again." };
  const { error } = await supabase.from("reports").insert({
    reporter_id: me,
    target_user_id: parsed.data.target,
    event_id: parsed.data.event_id ?? null,
    reason: parsed.data.reason,
    details: parsed.data.details.trim(),
  });
  return error ? { error: "We couldn't send the report." } : { ok: true };
}
