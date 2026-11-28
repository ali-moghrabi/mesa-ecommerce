// Font pair "luxe" (see config/font-pairs.ts). scripts/use-site.mjs re-exports the chosen pair from config/fonts.ts.
import { Cormorant_Garamond, Manrope } from "next/font/google";

const heading = Cormorant_Garamond({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-heading-face",
  weight: ["500","600","700"],
});

const body = Manrope({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-body-face",
});

export const fontVariables = `${heading.variable} ${body.variable}`;
