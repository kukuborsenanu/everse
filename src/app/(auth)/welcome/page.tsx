import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { OnboardingForm } from "@/components/attendee/OnboardingForm";
import { safeNext } from "@/lib/security/safe-next";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Welcome" };

export default async function WelcomePage({ searchParams }: PageProps<"/welcome">) {
  const params = await searchParams;
  const next = safeNext(Array.isArray(params.next) ? params.next[0] : params.next);

  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/signin");
  const { data: auth } = await supabase.auth.getClaims();
  const userId = auth?.claims?.sub as string | undefined;
  if (!userId) redirect(`/signin?next=${encodeURIComponent(next)}`);

  const { data: profile } = await supabase
    .from("profiles")
    .select("display_name, headline, interests, onboarded_at")
    .eq("id", userId)
    .single();

  // Returning people skip straight through.
  if (profile?.onboarded_at) redirect(next);

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-wide">Welcome</h1>
        <p className="mt-2 text-sm text-ink-muted">Thirty seconds, then you&rsquo;re in. You can change all of this later.</p>
      </div>
      <OnboardingForm
        next={next}
        defaults={{
          display_name: profile?.display_name ?? "",
          headline: profile?.headline ?? "",
          interests: profile?.interests ?? [],
        }}
      />
    </div>
  );
}
