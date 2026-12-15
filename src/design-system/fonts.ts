import { Inter, JetBrains_Mono, Orbitron } from "next/font/google";

/**
 * Typography roles (see plan, "Typography"):
 * - Orbitron: display only. Headlines, big counters, Spotlight names.
 *   Never in paragraphs, forms, buttons or tables. Minimum 24px in apps.
 * - Inter: all interface and body text.
 * - JetBrains Mono: timestamps, event codes, small system labels.
 * next/font self-hosts the files at build time: no runtime Google requests.
 */
export const orbitron = Orbitron({
  subsets: ["latin"],
  variable: "--font-orbitron",
  display: "swap",
});

export const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const fontVariables = `${orbitron.variable} ${inter.variable} ${jetbrainsMono.variable}`;
