"use server";

import { redirect } from "next/navigation";
import { safeNext } from "@/lib/security/safe-next";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { parseContactForm } from "./contact-schema";
import { parseProfileForm } from "./profile-schema";

export type ProfileFormState = { error?: string; fieldErrors?: Record<string, string> };

/** Save the short onboarding profile, then continue where the person was going. */
export async function saveOnboardingProfile(_prev: ProfileFormState, form: FormData): Promise<ProfileFormState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Sign-in is not configured." };

  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub as string | undefined;
  if (!userId) redirect("/signin");

  const parsed = parseProfileForm(form);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) fieldErrors[String(issue.path[0])] = issue.message;
    return { fieldErrors };
  }

  const { error } = await supabase
    .from("profiles")
    .update({ ...parsed.data, onboarded_at: new Date().toISOString() })
    .eq("id", userId);
  if (error) return { error: "We couldn't save your profile. Try again." };

  redirect(safeNext(form.get("next")));
}

export type SaveState = { ok?: boolean; error?: string; fieldErrors?: Record<string, string> };

/** Profile page: public profile plus private contact details in one save. */
export async function saveProfileAndContacts(_prev: SaveState, form: FormData): Promise<SaveState> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return { error: "Not configured." };
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub as string | undefined;
  if (!userId) redirect("/signin");

  const profile = parseProfileForm(form);
  const contacts = parseContactForm(form);
  const fieldErrors: Record<string, string> = {};
  if (!profile.success) for (const i of profile.error.issues) fieldErrors[String(i.path[0])] = i.message;
  if (!contacts.success) for (const i of contacts.error.issues) fieldErrors[i.path.join("_")] = i.message;
  if (!profile.success || !contacts.success) return { fieldErrors };

  const [a, b] = await Promise.all([
    supabase.from("profiles").update(profile.data).eq("id", userId),
    supabase.from("profile_contacts").update(contacts.data).eq("user_id", userId),
  ]);
  if (a.error || b.error) return { error: "We couldn't save. Try again." };
  return { ok: true };
}
