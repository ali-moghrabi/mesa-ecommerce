// Font pair "minimal" (see config/font-pairs.ts). scripts/use-site.mjs re-exports the chosen pair from config/fonts.ts.
import { Inter } from "next/font/google";

/** One family for headings and body. */
const body = Inter({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-body-face",
});

export const fontVariables = body.variable;
