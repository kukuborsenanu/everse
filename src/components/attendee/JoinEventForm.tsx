"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { joinEvent, type JoinState } from "@/features/events/actions";

type Visibility = "attendees" | "hidden";

const options: Array<{ value: Visibility; title: string; body: string }> = [
  {
    value: "attendees",
    title: "Let attendees find me",
    body: "People at this event can see your name, photo, headline and interests, and ask to connect.",
  },
  {
    value: "hidden",
    title: "Stay hidden",
    body: "Only the organisers see you're here. You can still vote and take part.",
  },
];

/**
 * The privacy choice at join time, with a live preview of what others
 * will see. Defaults: discoverable to attendees, NOT open to Spotlight.
 */
export function JoinEventForm({
  code,
  preview,
}: {
  code: string;
  preview: { name: string; headline: string; interests: string[] };
}) {
  const [state, action, pending] = useActionState<JoinState, FormData>(joinEvent, {});
  const [visibility, setVisibility] = useState<Visibility>("attendees");
  const [spotlight, setSpotlight] = useState(false);

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="code" value={code} />

      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-medium">Who can see you at this event?</legend>
        {options.map((o) => (
          <label
            key={o.value}
            className={`flex cursor-pointer gap-3 border p-4 transition-colors duration-150 ${
              visibility === o.value ? "border-accent-text bg-accent/10" : "border-line hover:border-ink-muted"
            }`}
          >
            <input
              type="radio"
              name="visibility"
              value={o.value}
              checked={visibility === o.value}
              onChange={() => setVisibility(o.value)}
              className="mt-1 accent-[var(--ev-accent-primary)]"
            />
            <span>
              <span className="block font-medium">{o.title}</span>
              <span className="mt-1 block text-sm text-ink-muted">{o.body}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {visibility === "attendees" ? (
        <div className="border border-line bg-surface p-4" aria-live="polite">
          <p className="font-mono text-[11px] uppercase tracking-widest text-ink-muted">Others will see</p>
          <p className="mt-2 font-medium">{preview.name || "Your name"}</p>
          {preview.headline ? <p className="text-sm text-ink-muted">{preview.headline}</p> : null}
          {preview.interests.length ? (
            <p className="mt-2 flex flex-wrap gap-1.5">
              {preview.interests.map((i) => (
                <span key={i} className="rounded-sm border border-line px-2 py-0.5 text-xs text-ink-muted">
                  {i}
                </span>
              ))}
            </p>
          ) : null}
        </div>
      ) : null}

      <label
        className={`flex gap-3 border p-4 ${visibility === "hidden" ? "border-line opacity-50" : "cursor-pointer border-line"}`}
      >
        <input
          type="checkbox"
          name="open_to_spotlight"
          checked={visibility === "attendees" && spotlight}
          disabled={visibility === "hidden"}
          onChange={(e) => setSpotlight(e.target.checked)}
          className="mt-1 accent-[var(--ev-signal-special)]"
        />
        <span>
          <span className="block font-medium">I&rsquo;m open to the Spotlight</span>
          <span className="mt-1 block text-sm text-ink-muted">
            The MC may invite you onto the big screen. You&rsquo;ll still be asked on your phone first, and you choose
            what&rsquo;s shown. Off unless you tick it.
          </span>
        </span>
      </label>

      {state.error ? (
        <p role="alert" className="text-sm text-danger">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending}>
        {pending ? "Joining…" : "Join the event"}
      </Button>
    </form>
  );
}
