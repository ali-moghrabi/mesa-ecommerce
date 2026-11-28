// Font pair "editorial" (see config/font-pairs.ts). scripts/use-site.mjs re-exports the chosen pair from config/fonts.ts.
import { Fraunces, Inter } from "next/font/google";

const heading = Fraunces({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-heading-face",
});

const body = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-body-face",
});

export const fontVariables = `${heading.variable} ${body.variable}`;
