"use client";

import { useEffect, useMemo, useState, useSyncExternalStore } from "react";

/**
 * Hero centrepiece (pilot version): a simulated room filling up.
 * Each point is an attendee arriving; lines are people connecting.
 * Lightweight SVG, no 3D (deferred to the full marketing site).
 * With reduced motion it renders the room already full and still.
 */
const TOTAL = 64;
const START = 12;

// Deterministic pseudo-random layout so server and client agree.
function seeded(i: number) {
  const x = Math.sin(i * 12.9898) * 43758.5453;
  return x - Math.floor(x);
}

type Node = { x: number; y: number; r: number };

const REDUCED = "(prefers-reduced-motion: reduce)";
function subscribeReduced(onChange: () => void) {
  const mq = window.matchMedia(REDUCED);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}
function useReducedMotion() {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED).matches,
    () => false,
  );
}

export function SignalField() {
  const nodes = useMemo<Node[]>(
    () =>
      Array.from({ length: TOTAL }, (_, i) => {
        const angle = seeded(i + 1) * Math.PI * 2;
        const radius = 0.18 + Math.sqrt(seeded(i + 101)) * 0.78;
        return {
          x: 50 + Math.cos(angle) * radius * 46,
          y: 50 + Math.sin(angle) * radius * 40,
          r: 0.55 + seeded(i + 201) * 0.6,
        };
      }),
    [],
  );

  const links = useMemo(() => {
    const out: Array<[number, number]> = [];
    for (let i = 3; i < TOTAL; i += 3) {
      let best = 0;
      let bestD = Infinity;
      for (let j = 0; j < i; j++) {
        const d = (nodes[i].x - nodes[j].x) ** 2 + (nodes[i].y - nodes[j].y) ** 2;
        if (d < bestD) {
          bestD = d;
          best = j;
        }
      }
      out.push([best, i]);
    }
    return out;
  }, [nodes]);

  const reduced = useReducedMotion();
  const [tick, setTick] = useState(START);
  const count = reduced ? TOTAL : tick;

  useEffect(() => {
    if (reduced) return;
    const id = window.setInterval(() => {
      setTick((c) => (c >= TOTAL ? START : c + 1));
    }, 900);
    return () => window.clearInterval(id);
  }, [reduced]);

  const newest = count - 1;
  const attendees = 87 + count * 3; // illustrative counter for the simulation

  return (
    <div className="relative aspect-[4/3] w-full" aria-hidden>
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet" className="absolute inset-0 size-full">
        <defs>
          <radialGradient id="ev-core" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#245BFF" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#245BFF" stopOpacity="0" />
          </radialGradient>
        </defs>
        <ellipse cx="50" cy="50" rx="34" ry="30" fill="url(#ev-core)" />
        {links.map(([a, b]) =>
          b < count ? (
            <line
              key={`${a}-${b}`}
              x1={nodes[a].x}
              y1={nodes[a].y}
              x2={nodes[b].x}
              y2={nodes[b].y}
              stroke="#00D9FF"
              strokeOpacity={b === newest ? 0.9 : 0.22}
              strokeWidth={0.18}
              className="transition-[stroke-opacity] duration-700"
            />
          ) : null,
        )}
        {nodes.map((n, i) =>
          i < count ? (
            <g key={i}>
              {i === newest ? (
                <circle cx={n.x} cy={n.y} r={n.r * 3.2} fill="none" stroke="#00D9FF" strokeWidth={0.15} opacity={0.8}>
                  <animate attributeName="r" from={n.r} to={n.r * 5} dur="0.9s" repeatCount="1" />
                  <animate attributeName="opacity" from="0.9" to="0" dur="0.9s" repeatCount="1" fill="freeze" />
                </circle>
              ) : null}
              <circle cx={n.x} cy={n.y} r={n.r} fill={i === newest ? "#00D9FF" : "#F5F7FF"} fillOpacity={i === newest ? 1 : 0.75} />
            </g>
          ) : null,
        )}
      </svg>

      <div className="absolute left-0 top-0 flex flex-col gap-1">
        <span className="font-mono text-[11px] uppercase tracking-widest text-live">Live · simulation</span>
        <span className="font-display text-4xl font-semibold tabular-nums sm:text-5xl">{attendees}</span>
        <span className="text-xs text-ink-muted">people in the room</span>
      </div>

      <div className="absolute bottom-2 right-0 max-w-[15rem] border border-line bg-raised/90 p-3 text-xs">
        <p className="font-mono uppercase tracking-widest text-special">Spotlight</p>
        <p className="mt-1 text-ink">Ama said yes. Stepping into the light…</p>
      </div>
    </div>
  );
}
