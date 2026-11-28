import { readableOn } from "./color";
import type { ColorSet, Theme } from "./schema";

/**
 * Theme tokens from the site config → CSS custom properties.
 * Names follow shadcn (background/foreground/primary…) so the primitives work unchanged;
 * globals.css maps them into Tailwind's @theme.
 */

const mix = (a: string, b: string, pct: number) => `color-mix(in oklab, ${a}, ${b} ${pct}%)`;

function colorVars(c: ColorSet): Record<string, string> {
  const surface = c.surface ?? mix(c.background, c.text, 4);
  const border = c.border ?? mix(c.background, c.text, 14);

  return {
    "--background": c.background,
    "--foreground": c.text,
    "--card": surface,
    "--card-foreground": c.text,
    "--popover": c.background,
    "--popover-foreground": c.text,
    "--primary": c.primary,
    "--primary-foreground": readableOn(c.primary),
    "--secondary": mix(c.background, c.text, 7),
    "--secondary-foreground": c.text,
    "--muted": surface,
    "--muted-foreground": c.muted,
    "--accent": c.accent,
    "--accent-foreground": readableOn(c.accent),
    "--border": border,
    "--input": mix(c.background, c.text, 22),
    "--ring": c.primary,
  };
}

const RADIUS: Record<Theme["radius"], string> = { sharp: "0px", soft: "0.5rem", round: "1rem" };

const SHADOW: Record<Theme["shadow"], { card: string; float: string }> = {
  none: { card: "none", float: "0 0 0 1px var(--border)" },
  soft: {
    card: "0 1px 2px rgb(0 0 0 / 0.04), 0 4px 16px -8px rgb(0 0 0 / 0.08)",
    float: "0 12px 40px -12px rgb(0 0 0 / 0.25)",
  },
  strong: {
    card: "0 2px 4px rgb(0 0 0 / 0.06), 0 12px 32px -12px rgb(0 0 0 / 0.22)",
    float: "0 24px 64px -16px rgb(0 0 0 / 0.4)",
  },
};

/** Vertical rhythm for sections, mobile → desktop. */
const DENSITY: Record<Theme["density"], [string, string]> = {
  compact: ["3rem", "5rem"],
  comfortable: ["4.5rem", "7.5rem"],
  airy: ["6rem", "10rem"],
};

const TRACKING: Record<Theme["fonts"]["headingTracking"], string> = {
  tight: "-0.03em",
  normal: "-0.01em",
  wide: "0.04em",
};

const toDecls = (vars: Record<string, string>) =>
  Object.entries(vars)
    .map(([k, v]) => `${k}:${v};`)
    .join("");

export function themeVars(theme: Theme): Record<string, string> {
  const radius = RADIUS[theme.radius];
  const [sectionY, sectionYLg] = DENSITY[theme.density];
  return {
    "--radius": radius,
    "--mesa-radius-button": theme.buttonShape === "pill" ? "999px" : radius,
    "--mesa-shadow-card": SHADOW[theme.shadow].card,
    "--mesa-shadow-float": SHADOW[theme.shadow].float,
    "--mesa-section-y": sectionY,
    "--mesa-section-y-lg": sectionYLg,
    "--mesa-heading-tracking": TRACKING[theme.fonts.headingTracking],
    "--mesa-heading-case": theme.fonts.headingCase === "uppercase" ? "uppercase" : "none",
  };
}

export function generateThemeCss(theme: Theme): string {
  const light = theme.mode === "dark" && theme.colors.dark ? theme.colors.dark : theme.colors.light;
  let css = `:root{${toDecls({ ...themeVars(theme), ...colorVars(light) })}}`;
  if (theme.mode === "both" && theme.colors.dark) css += `.dark{${toDecls(colorVars(theme.colors.dark))}}`;
  return css;
}
