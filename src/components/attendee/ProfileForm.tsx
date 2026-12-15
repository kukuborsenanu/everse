"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { saveProfileAndContacts, type SaveState } from "@/features/profiles/actions";
import { LINK_KEYS } from "@/features/profiles/contact-schema";
import { INTEREST_OPTIONS, MAX_INTERESTS } from "@/features/profiles/profile-schema";

const linkLabels: Record<(typeof LINK_KEYS)[number], string> = {
  linkedin: "LinkedIn",
  x: "X",
  instagram: "Instagram",
  website: "Website",
};

export function ProfileForm({
  profile,
  contacts,
}: {
  profile: { display_name: string; headline: string; interests: string[] };
  contacts: { email: string | null; phone: string | null; links: Record<string, string> };
}) {
  const [state, action, pending] = useActionState<SaveState, FormData>(saveProfileAndContacts, {});
  const [interests, setInterests] = useState(profile.interests);
  const toggle = (i: string) =>
    setInterests((l) => (l.includes(i) ? l.filter((x) => x !== i) : l.length < MAX_INTERESTS ? [...l, i] : l));
  const fe = state.fieldErrors ?? {};

  return (
    <form action={action} className="flex flex-col gap-8">
      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold">Public profile</h2>
          <p className="text-sm text-ink-muted">Shown to attendees at events where you choose to be found.</p>
        </div>
        <Field label="Name" error={fe.display_name}>
          <Input name="display_name" defaultValue={profile.display_name} required maxLength={80} autoComplete="name" />
        </Field>
        <Field label="Headline" error={fe.headline}>
          <Input name="headline" defaultValue={profile.headline} maxLength={120} />
        </Field>
        <fieldset>
          <legend className="mb-2 text-sm font-medium">Interests (up to {MAX_INTERESTS})</legend>
          <div className="flex flex-wrap gap-2">
            {INTEREST_OPTIONS.map((i) => {
              const on = interests.includes(i);
              return (
                <label
                  key={i}
                  className={`cursor-pointer rounded-md border px-3 py-1.5 text-sm ${on ? "border-accent-text bg-accent/15" : "border-line text-ink-muted"}`}
                >
                  <input type="checkbox" name="interests" value={i} checked={on} onChange={() => toggle(i)} className="sr-only" />
                  {i}
                </label>
              );
            })}
          </div>
        </fieldset>
      </section>

      <section className="flex flex-col gap-4">
        <div>
          <h2 className="text-lg font-semibold">Contact details</h2>
          <p className="text-sm text-ink-muted">Private. Only people whose connection you accept can see these. Leave any blank.</p>
        </div>
        <Field label="Email" error={fe.email}>
          <Input name="email" type="email" defaultValue={contacts.email ?? ""} autoComplete="email" />
        </Field>
        <Field label="Phone or WhatsApp" error={fe.phone}>
          <Input name="phone" type="tel" defaultValue={contacts.phone ?? ""} autoComplete="tel" placeholder="+233 …" />
        </Field>
        {LINK_KEYS.map((k) => (
          <Field key={k} label={linkLabels[k]} error={fe[`links_${k}`]}>
            <Input name={`link_${k}`} type="url" defaultValue={contacts.links[k] ?? ""} placeholder="https://" />
          </Field>
        ))}
      </section>

      {state.error ? <p role="alert" className="text-sm text-danger">{state.error}</p> : null}
      {state.ok ? <p role="status" className="text-sm text-success">Saved.</p> : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save"}
      </Button>
    </form>
  );
}
