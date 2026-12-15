import { describe, expect, it } from "vitest";
import { rankPeople, reasonToConnect, type Person } from "@/features/discovery/rank";

const p = (name: string, interests: string[], here = false): Person => ({
  user_id: name,
  display_name: name,
  headline: "",
  interests,
  avatar_path: null,
  checked_in_at: here ? "2027-01-17T10:00:00Z" : null,
});

describe("rankPeople", () => {
  const people = [p("Zed", ["Music"]), p("Ama", ["AI", "Design"]), p("Kofi", ["AI"], true), p("Esi", ["AI"])];

  it("puts most shared interests first, then people in the room, then by name", () => {
    expect(rankPeople(["AI", "Design"], people).map((r) => r.display_name)).toEqual(["Ama", "Kofi", "Esi", "Zed"]);
  });

  it("filters by one interest", () => {
    expect(rankPeople([], people, "Music").map((r) => r.display_name)).toEqual(["Zed"]);
  });
});

describe("reasonToConnect", () => {
  it("explains shared interests in plain words", () => {
    expect(reasonToConnect([])).toBeNull();
    expect(reasonToConnect(["AI"])).toBe("You both follow AI");
    expect(reasonToConnect(["AI", "Design"])).toBe("You both follow AI and Design");
    expect(reasonToConnect(["AI", "Design", "Music"])).toBe("You share 3 interests");
  });
});
