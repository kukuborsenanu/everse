export type Person = {
  user_id: string;
  display_name: string;
  headline: string;
  interests: string[];
  avatar_path: string | null;
  checked_in_at: string | null;
};

export type RankedPerson = Person & { shared: string[] };

/**
 * Order people for discovery: most shared interests first, then people
 * already in the room, then by name. Optionally keep only one interest.
 */
export function rankPeople(myInterests: string[], people: Person[], filter?: string): RankedPerson[] {
  const mine = new Set(myInterests);
  return people
    .filter((p) => !filter || p.interests.includes(filter))
    .map((p) => ({ ...p, shared: p.interests.filter((i) => mine.has(i)) }))
    .sort(
      (a, b) =>
        b.shared.length - a.shared.length ||
        Number(Boolean(b.checked_in_at)) - Number(Boolean(a.checked_in_at)) ||
        a.display_name.localeCompare(b.display_name),
    );
}

/** One line explaining why two people might talk. */
export function reasonToConnect(shared: string[]): string | null {
  if (shared.length === 0) return null;
  if (shared.length === 1) return `You both follow ${shared[0]}`;
  if (shared.length === 2) return `You both follow ${shared[0]} and ${shared[1]}`;
  return `You share ${shared.length} interests`;
}
