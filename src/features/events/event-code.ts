/** Same alphabet as public.generate_event_code(): no 0/O or 1/I/L. */
export const EVENT_CODE_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
const CODE_RE = /^[A-HJKMNP-Z2-9]{6}$/;

/** Normalise what a person typed ("ab3 k9q" → "AB3K9Q"), or null if invalid. */
export function normaliseEventCode(input: string): string | null {
  const code = input.toUpperCase().replace(/[\s-]/g, "");
  return CODE_RE.test(code) ? code : null;
}
