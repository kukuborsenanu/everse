import { describe, expect, it } from "vitest";
import { parseContactForm } from "@/features/profiles/contact-schema";

const form = (entries: Record<string, string>) => {
  const f = new FormData();
  for (const [k, v] of Object.entries(entries)) f.set(k, v);
  return f;
};

describe("parseContactForm", () => {
  it("drops empty fields and adds https to bare links", () => {
    const r = parseContactForm(form({ email: "", phone: "+233 20 000 0000", link_linkedin: "linkedin.com/in/ama" }));
    expect(r.success).toBe(true);
    if (r.success) expect(r.data).toEqual({ email: null, phone: "+233 20 000 0000", links: { linkedin: "https://linkedin.com/in/ama" } });
  });

  it("rejects javascript: links and bad phone numbers", () => {
    expect(parseContactForm(form({ link_website: "javascript:alert(1)" })).success).toBe(false);
    expect(parseContactForm(form({ phone: "call me" })).success).toBe(false);
  });
});
