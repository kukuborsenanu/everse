import type { Metadata } from "next";
import { SignInForm } from "@/components/attendee/SignInForm";
import { safeNext } from "@/lib/security/safe-next";

export const metadata: Metadata = { title: "Sign in" };

const headings = {
  host: "Host your event",
  attend: "Join the room",
  default: "Sign in or create an account",
} as const;

export default async function SignInPage({ searchParams }: PageProps<"/signin">) {
  const params = await searchParams;
  const intent = params.intent === "host" || params.intent === "attend" ? params.intent : "default";
  const fallback = intent === "host" ? "/console" : "/app";
  const next = safeNext(Array.isArray(params.next) ? params.next[0] : params.next, fallback);

  return <SignInForm next={`/welcome?next=${encodeURIComponent(next)}`} heading={headings[intent]} />;
}
