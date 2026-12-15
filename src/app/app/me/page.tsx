import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ProfileForm } from "@/components/attendee/ProfileForm";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Your profile" };

export default async function MePage() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/signin");
  const { data: auth } = await supabase.auth.getClaims();
  const me = auth?.claims?.sub as string | undefined;
  if (!me) redirect("/signin");

  const [{ data: profile }, { data: contacts }] = await Promise.all([
    supabase.from("profiles").select("display_name, headline, interests").eq("id", me).single(),
    supabase.from("profile_contacts").select("email, phone, links").eq("user_id", me).single(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-2xl font-semibold tracking-wide">Your profile</h1>
      <ProfileForm
        profile={{ display_name: profile?.display_name ?? "", headline: profile?.headline ?? "", interests: profile?.interests ?? [] }}
        contacts={{ email: contacts?.email ?? null, phone: contacts?.phone ?? null, links: (contacts?.links as Record<string, string>) ?? {} }}
      />
    </div>
  );
}
