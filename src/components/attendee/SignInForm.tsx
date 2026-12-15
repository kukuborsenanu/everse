"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Step = { kind: "email" } | { kind: "code"; email: string };

/**
 * Passwordless sign-in: email a 6-digit code, or continue with Google.
 * Signing in and signing up are the same flow, so nobody picks an
 * account type here.
 */
export function SignInForm({ next, heading }: { next: string; heading: string }) {
  const router = useRouter();
  const supabase = getSupabaseBrowserClient();
  const [step, setStep] = useState<Step>({ kind: "email" });
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (!supabase) {
    return (
      <p role="alert" className="text-warning">
        Sign-in is not configured yet. Add the Supabase keys to the environment (see .env.example).
      </p>
    );
  }

  function sendCode(formData: FormData) {
    const email = String(formData.get("email") ?? "").trim();
    setError(null);
    startTransition(async () => {
      const { error } = await supabase!.auth.signInWithOtp({
        email,
        options: { shouldCreateUser: true },
      });
      if (error) {
        setError(
          error.status === 429
            ? "Too many sign-in attempts right now. Wait a minute, or continue with Google."
            : "We couldn't send a code to that address. Check it and try again.",
        );
        return;
      }
      setStep({ kind: "code", email });
    });
  }

  function verifyCode(formData: FormData) {
    if (step.kind !== "code") return;
    const token = String(formData.get("code") ?? "").replace(/\s/g, "");
    setError(null);
    startTransition(async () => {
      const { error } = await supabase!.auth.verifyOtp({ email: step.email, token, type: "email" });
      if (error) {
        setError("That code didn't work. Check the latest email, or send a new code.");
        return;
      }
      router.replace(next);
      router.refresh();
    });
  }

  function continueWithGoogle() {
    setError(null);
    startTransition(async () => {
      const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`;
      const { error } = await supabase!.auth.signInWithOAuth({ provider: "google", options: { redirectTo } });
      if (error) setError("Google sign-in isn't available right now. Use your email instead.");
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-2xl font-semibold tracking-wide sm:text-3xl">{heading}</h1>

      {step.kind === "email" ? (
        <>
          <Button variant="secondary" onClick={continueWithGoogle} disabled={pending}>
            Continue with Google
          </Button>
          <div className="flex items-center gap-3 text-xs text-ink-muted" aria-hidden>
            <span className="h-px flex-1 bg-line" /> or <span className="h-px flex-1 bg-line" />
          </div>
          <form action={sendCode} className="flex flex-col gap-4">
            <Field label="Email" hint="We'll email you a 6-digit code. No password needed.">
              <Input name="email" type="email" autoComplete="email" inputMode="email" required placeholder="you@example.com" />
            </Field>
            <Button type="submit" disabled={pending}>
              {pending ? "Sending…" : "Email me a code"}
            </Button>
          </form>
        </>
      ) : (
        <form action={verifyCode} className="flex flex-col gap-4">
          <p className="text-sm text-ink-muted">
            We sent a code to <span className="text-ink">{step.email}</span>.
          </p>
          <Field label="6-digit code">
            <Input
              name="code"
              inputMode="numeric"
              autoComplete="one-time-code"
              pattern="[0-9 ]{6,8}"
              maxLength={8}
              required
              autoFocus
              className="font-mono text-xl tracking-[0.4em]"
            />
          </Field>
          <Button type="submit" disabled={pending}>
            {pending ? "Checking…" : "Continue"}
          </Button>
          <button type="button" className="text-sm text-accent-text underline-offset-4 hover:underline" onClick={() => setStep({ kind: "email" })}>
            Use a different email
          </button>
        </form>
      )}

      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : null}
    </div>
  );
}
