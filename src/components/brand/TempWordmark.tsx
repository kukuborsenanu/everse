/**
 * TEMPORARY WORDMARK. Not an official logo.
 *
 * "Everse" is an experimental working name and no logo direction has been
 * chosen yet. This is plain Orbitron text plus a small live node, so it can
 * be swapped for the final mark by replacing this one component.
 * See brand/temporary/README.md.
 */
export function TempWordmark({ className = "" }: { className?: string }) {
  return (
    <span
      className={`inline-flex items-center gap-2 font-display text-base font-semibold tracking-[0.18em] uppercase ${className}`}
      data-temporary-brand-asset="true"
      aria-label="Everse (temporary wordmark)"
    >
      <span aria-hidden className="relative inline-block size-2 rounded-full bg-live text-live pulse-ring" />
      Everse
    </span>
  );
}
