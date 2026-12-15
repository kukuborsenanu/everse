"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Field";
import { createEvent, type CreateEventState } from "@/features/events/console-actions";

export function CreateEventForm() {
  const [state, action, pending] = useActionState<CreateEventState, FormData>(createEvent, {});
  return (
    <form action={action} className="grid gap-4 sm:grid-cols-3 sm:items-end">
      <Field label="Event name">
        <Input name="name" required maxLength={120} placeholder="Accra Builders Night" />
      </Field>
      <Field label="Venue">
        <Input name="venue" maxLength={200} placeholder="Accra, Ghana" />
      </Field>
      <Field label="Starts (GMT)">
        <Input name="starts_at" type="datetime-local" />
      </Field>
      {state.error ? (
        <p role="alert" className="text-sm text-danger sm:col-span-3">
          {state.error}
        </p>
      ) : null}
      <div className="sm:col-span-3">
        <Button type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create event"}
        </Button>
      </div>
    </form>
  );
}
