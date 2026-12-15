import { z } from "zod";

/** Pilot interest list. Fixed options keep discovery and matching clean. */
export const INTEREST_OPTIONS = [
  "Technology",
  "Startups",
  "Design",
  "AI",
  "Fintech",
  "Marketing",
  "Media",
  "Music",
  "Fashion",
  "Education",
  "Health",
  "Climate",
  "Agriculture",
  "Policy",
  "Investing",
  "Community",
] as const;

export const MAX_INTERESTS = 5;

export const profileSchema = z.object({
  display_name: z.string().trim().min(1, "Add your name").max(80),
  headline: z.string().trim().max(120).default(""),
  interests: z
    .array(z.string())
    .transform((list) => [...new Set(list)].filter((i) => (INTEREST_OPTIONS as readonly string[]).includes(i)))
    .refine((list) => list.length <= MAX_INTERESTS, `Pick up to ${MAX_INTERESTS}`),
});

export type ProfileInput = z.infer<typeof profileSchema>;

export function parseProfileForm(form: FormData) {
  return profileSchema.safeParse({
    display_name: String(form.get("display_name") ?? ""),
    headline: String(form.get("headline") ?? ""),
    interests: form.getAll("interests").map(String),
  });
}
