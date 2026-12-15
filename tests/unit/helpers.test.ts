import { describe, expect, it } from "vitest";
import { normaliseEventCode } from "@/features/events/event-code";
import { INTEREST_OPTIONS, parseProfileForm } from "@/features/profiles/profile-schema";
import { safeNext } from "@/lib/security/safe-next";

describe("safeNext", () => {
  it("keeps same-site paths", () => {
    expect(safeNext("/e/AB3K9Q?x=1")).toBe("/e/AB3K9Q?x=1");
  });
  it.each(["https://evil.test", "//evil.test", "/\\evil.test", "", undefined, "javascript:alert(1)", "/a\nb"])(
    "rejects %s",
    (value) => {
      expect(safeNext(value)).toBe("/app");
    },
  );
});

describe("normaliseEventCode", () => {
  it("accepts typed codes with spaces and lower case", () => {
    expect(normaliseEventCode("ab3 k9q")).toBe("AB3K9Q");
    expect(normaliseEventCode("AB3-K9Q")).toBe("AB3K9Q");
  });
  it("rejects look-alike characters and wrong lengths", () => {
    expect(normaliseEventCode("AB0K9Q")).toBeNull();
    expect(normaliseEventCode("AB1K9Q")).toBeNull();
    expect(normaliseEventCode("AB3K9")).toBeNull();
  });
});

describe("parseProfileForm", () => {
  it("trims fields and keeps known interests only", () => {
    const form = new FormData();
    form.set("display_name", "  Ama Mensah ");
    form.set("headline", "Product designer");
    form.append("interests", INTEREST_OPTIONS[0]);
    form.append("interests", "Not a real interest");
    const result = parseProfileForm(form);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.display_name).toBe("Ama Mensah");
      expect(result.data.interests).toEqual([INTEREST_OPTIONS[0]]);
    }
  });
  it("requires a name", () => {
    const form = new FormData();
    form.set("display_name", " ");
    expect(parseProfileForm(form).success).toBe(false);
  });
});
