"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { saveOnboardingProfile, type ProfileFormState } from "@/features/profiles/actions";
import { INTEREST_OPTIONS, MAX_INTERESTS } from "@/features/profiles/profile-schema";

export function OnboardingForm({
  next,
  defaults,
}: {
  next: string;
  defaults: { display_name: string; headline: string; interests: string[] };
}) {
  const [state, action, pending] = useActionState<ProfileFormState, FormData>(saveOnboardingProfile, {});
  const [interests, setInterests] = useState<string[]>(defaults.interests);

  function toggle(interest: string) {
    setInterests((list) =>
      list.includes(interest) ? list.filter((i) => i !== interest) : list.length < MAX_INTERESTS ? [...list, interest] : list,
    );
  }

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="next" value={next} />
      <Field label="Your name" error={state.fieldErrors?.display_name}>
        <Input name="display_name" defaultValue={defaults.display_name} autoComplete="name" required maxLength={80} />
      </Field>
      <Field label="Headline" hint="What you do, in a few words. For example: Product designer at a fintech.">
        <Input name="headline" defaultValue={defaults.headline} maxLength={120} />
      </Field>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-2 text-sm font-medium">
          Interests <span className="font-normal text-ink-muted">(up to {MAX_INTERESTS}, helps people find you)</span>
        </legend>
        <div className="flex flex-wrap gap-2">
          {INTEREST_OPTIONS.map((interest) => {
            const on = interests.includes(interest);
            return (
              <label
                key={interest}
                className={`cursor-pointer rounded-md border px-3 py-1.5 text-sm transition-colors duration-150 ${
                  on ? "border-accent-text bg-accent/15 text-ink" : "border-line text-ink-muted hover:text-ink"
                }`}
              >
                <input
                  type="checkbox"
                  name="interests"
                  value={interest}
                  checked={on}
                  onChange={() => toggle(interest)}
                  className="sr-only"
                />
                {interest}
              </label>
            );
          })}
        </div>
        {state.fieldErrors?.interests ? <span className="text-sm text-danger">{state.fieldErrors.interests}</span> : null}
      </fieldset>

      {state.error ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Continue"}
      </Button>
      <p className="text-xs text-ink-muted">
        You choose who sees your profile for each event. Contact details are only shared with people you accept.
      </p>
    </form>
  );
}
