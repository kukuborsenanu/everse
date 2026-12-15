"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { goToEventCode, type JoinState } from "@/features/events/actions";

export function CodeEntryForm() {
  const [state, action, pending] = useActionState<JoinState, FormData>(goToEventCode, {});
  return (
    <form action={action} className="flex flex-col gap-4">
      <Field label="Event code" error={state.error} hint="Shown on the screen and posters at the venue.">
        <Input
          name="code"
          required
          autoFocus
          autoCapitalize="characters"
          autoComplete="off"
          maxLength={8}
          placeholder="AB3K9Q"
          className="font-mono text-xl uppercase tracking-[0.35em]"
        />
      </Field>
      <Button type="submit" disabled={pending}>
        Find event
      </Button>
    </form>
  );
}
