// Font pair "bold" (see config/font-pairs.ts). scripts/use-site.mjs re-exports the chosen pair from config/fonts.ts.
import { Bricolage_Grotesque, DM_Sans } from "next/font/google";

const heading = Bricolage_Grotesque({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-heading-face",
});

const body = DM_Sans({
  subsets: ["latin"],
  display: "swap",
  variable: "--font-body-face",
});

export const fontVariables = `${heading.variable} ${body.variable}`;
