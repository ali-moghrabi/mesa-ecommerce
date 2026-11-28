/** Colour helpers shared by the config schema (contrast checks) and the theme CSS generator. */

const expand = (hex: string) => {
  const h = hex.slice(1);
  return h.length === 3
    ? h
        .split("")
        .map((c) => c + c)
        .join("")
    : h;
};

export function luminance(hex: string): number {
  const h = expand(hex);
  const [r, g, b] = [0, 2, 4]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
}

const INK = "#0b0b0c";
const PAPER = "#ffffff";

/**
 * White or (soft) black text, whichever reads better on `bg`. Always ≥ 4.5:1 (WCAG AA):
 * max(contrast with #fff, contrast with #000) ≥ 4.58 for any colour, so on mid-tones where the
 * softer ink falls short we use pure black.
 */
export function readableOn(bg: string): string {
  const paper = contrast(bg, PAPER);
  const ink = contrast(bg, INK);
  if (paper >= 4.5 && paper >= ink) return PAPER;
  if (ink >= 4.5) return INK;
  return paper >= contrast(bg, "#000000") ? PAPER : "#000000";
}
