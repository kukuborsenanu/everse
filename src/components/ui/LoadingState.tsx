/** Quiet placeholder while request-time data streams in. */
export function LoadingState({ label = "Loading" }: { label?: string }) {
  return (
    <div role="status" className="flex items-center gap-3 py-10 text-sm text-ink-muted">
      <span aria-hidden className="relative inline-block size-1.5 rounded-full bg-live text-live pulse-ring" />
      {label}…
    </div>
  );
}
