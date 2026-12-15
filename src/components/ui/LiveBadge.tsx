/** A small system label such as "LIVE · 214 IN ROOM". Cyan means live. */
export function LiveBadge({ children }: { children: React.ReactNode }) {
  return (
    <span className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-live">
      <span aria-hidden className="relative inline-block size-1.5 rounded-full bg-live text-live pulse-ring" />
      {children}
    </span>
  );
}
