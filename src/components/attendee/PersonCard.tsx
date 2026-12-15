"use client";

import { useActionState, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/Field";
import { blockUser, reportUser, requestConnection, type ActionResult } from "@/features/connections/actions";

export type ConnectionState = "none" | "sent" | "received" | "connected";

export function PersonCard({
  eventId,
  person,
  reason,
  connection,
}: {
  eventId: string;
  person: { user_id: string; display_name: string; headline: string; interests: string[]; here: boolean };
  reason: string | null;
  connection: ConnectionState;
}) {
  const [mode, setMode] = useState<"idle" | "connect" | "report">("idle");
  const [connectState, connectAction, connecting] = useActionState<ActionResult, FormData>(requestConnection, {});
  const [reportState, reportAction, reporting] = useActionState<ActionResult, FormData>(reportUser, {});
  const status: ConnectionState = connectState.ok ? "sent" : connection;
  const initials = person.display_name
    .split(/\s+/)
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <li className="border border-line bg-raised p-4">
      <div className="flex gap-3">
        <span
          aria-hidden
          className="flex size-11 shrink-0 items-center justify-center rounded-sm border border-line bg-surface font-mono text-sm text-ink-muted"
        >
          {initials || "?"}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-medium">
            {person.display_name}
            {person.here ? <span className="size-1.5 rounded-full bg-live" title="In the room" aria-label="In the room" /> : null}
          </p>
          {person.headline ? <p className="text-sm text-ink-muted">{person.headline}</p> : null}
          {reason ? <p className="mt-1 text-xs text-accent-text">{reason}</p> : null}
          {person.interests.length ? (
            <p className="mt-2 flex flex-wrap gap-1.5">
              {person.interests.map((i) => (
                <span key={i} className="rounded-sm border border-line px-2 py-0.5 text-xs text-ink-muted">
                  {i}
                </span>
              ))}
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        {status === "none" && mode !== "connect" ? (
          <Button variant="secondary" className="min-h-9 px-4" onClick={() => setMode("connect")}>
            Connect
          </Button>
        ) : null}
        {status === "sent" ? <span className="text-sm text-ink-muted">Request sent</span> : null}
        {status === "received" ? <span className="text-sm text-accent-text">Wants to connect: see your inbox</span> : null}
        {status === "connected" ? <span className="text-sm text-success">Connected</span> : null}
        <details className="ml-auto text-sm text-ink-muted">
          <summary className="cursor-pointer list-none px-2 py-1 hover:text-ink" aria-label={`More options for ${person.display_name}`}>
            ···
          </summary>
          <div className="mt-2 flex flex-col items-end gap-2">
            <button type="button" className="hover:text-ink" onClick={() => setMode("report")}>
              Report
            </button>
            <form action={blockUser.bind(null, person.user_id, `/app/events/${eventId}/people`)}>
              <button className="text-danger">Block</button>
            </form>
          </div>
        </details>
      </div>

      {mode === "connect" && status === "none" ? (
        <form action={connectAction} className="mt-3 flex flex-col gap-2">
          <input type="hidden" name="addressee" value={person.user_id} />
          <input type="hidden" name="event_id" value={eventId} />
          <Textarea name="note" maxLength={280} placeholder="Add a short note (optional)" aria-label="Note" />
          <div className="flex gap-2">
            <Button type="submit" className="min-h-9 px-4" disabled={connecting}>
              Send request
            </Button>
            <Button variant="ghost" className="min-h-9" onClick={() => setMode("idle")}>
              Cancel
            </Button>
          </div>
          {connectState.error ? <p className="text-sm text-danger">{connectState.error}</p> : null}
        </form>
      ) : null}

      {mode === "report" ? (
        reportState.ok ? (
          <p className="mt-3 text-sm text-success">Thanks. The organisers will review this report.</p>
        ) : (
          <form action={reportAction} className="mt-3 flex flex-col gap-2 text-sm">
            <input type="hidden" name="target" value={person.user_id} />
            <input type="hidden" name="event_id" value={eventId} />
            <select name="reason" required defaultValue="" className="border border-line bg-surface p-2" aria-label="Reason">
              <option value="" disabled>
                Why are you reporting?
              </option>
              <option value="harassment">Harassment</option>
              <option value="spam">Spam</option>
              <option value="impersonation">Pretending to be someone else</option>
              <option value="inappropriate">Inappropriate profile</option>
              <option value="other">Something else</option>
            </select>
            <Textarea name="details" maxLength={1000} placeholder="Anything else we should know (optional)" aria-label="Details" />
            <div className="flex gap-2">
              <Button type="submit" variant="danger" className="min-h-9" disabled={reporting}>
                Send report
              </Button>
              <Button variant="ghost" className="min-h-9" onClick={() => setMode("idle")}>
                Cancel
              </Button>
            </div>
            {reportState.error ? <p className="text-danger">{reportState.error}</p> : null}
          </form>
        )
      ) : null}
    </li>
  );
}
