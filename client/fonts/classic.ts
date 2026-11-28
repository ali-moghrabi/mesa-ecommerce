// Font pair "classic" (see config/font-pairs.ts). scripts/use-site.mjs re-exports the chosen pair from config/fonts.ts.
import { Playfair_Display, Source_Sans_3 } from "next/font/google";

const heading = Playfair_Display({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-heading-face",
});

const body = Source_Sans_3({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-body-face",
});

export const fontVariables = `${heading.variable} ${body.variable}`;
