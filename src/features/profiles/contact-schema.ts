import { z } from "zod";

export const LINK_KEYS = ["linkedin", "x", "instagram", "website"] as const;

const httpsUrl = z
  .string()
  .trim()
  .max(300)
  .transform((v) => {
    if (!v) return v;
    if (/^http:\/\//i.test(v)) return v.replace(/^http:/i, "https:");
    // Any other scheme (javascript:, data:, mailto:…) is left as-is and rejected below.
    if (/^[a-z][a-z0-9+.-]*:/i.test(v)) return v;
    return `https://${v}`;
  })
  .refine((v) => v === "" || /^https:\/\/[^\s/$.?#].[^\s]*$/i.test(v), "Use a full web address");

export const contactSchema = z.object({
  email: z.union([z.literal(""), z.string().trim().email("Check the email address").max(254)]),
  phone: z
    .string()
    .trim()
    .max(32)
    .refine((v) => v === "" || /^\+?[0-9 ()-]{7,20}$/.test(v), "Check the phone number"),
  links: z.object(Object.fromEntries(LINK_KEYS.map((k) => [k, httpsUrl])) as Record<(typeof LINK_KEYS)[number], typeof httpsUrl>),
});

/** Parse the contact form; empty fields are dropped rather than stored as "". */
export function parseContactForm(form: FormData) {
  const parsed = contactSchema.safeParse({
    email: String(form.get("email") ?? ""),
    phone: String(form.get("phone") ?? ""),
    links: Object.fromEntries(LINK_KEYS.map((k) => [k, String(form.get(`link_${k}`) ?? "")])),
  });
  if (!parsed.success) return parsed;
  const links = Object.fromEntries(Object.entries(parsed.data.links).filter(([, v]) => v));
  return {
    success: true as const,
    data: { email: parsed.data.email || null, phone: parsed.data.phone || null, links },
  };
}
