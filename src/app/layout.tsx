import type { Metadata, Viewport } from "next";
import { fontVariables } from "@/design-system/fonts";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: "Everse: the intelligence layer behind live events",
    template: "%s · Everse",
  },
  description:
    "Scan in, meet the right people, take part, and step into the Spotlight. An experimental live layer for physical events.",
  robots: { index: false, follow: false }, // pilot: keep out of search engines
};

export const viewport: Viewport = {
  themeColor: "#080B14",
  colorScheme: "dark",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${fontVariables} h-full`}>
      <body className="min-h-full bg-canvas text-ink">{children}</body>
    </html>
  );
}
