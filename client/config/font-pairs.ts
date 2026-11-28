/**
 * Curated font pairings a shop picks by key in `theme.fonts`.
 * next/font needs static imports, so each pair lives in `fonts/<key>.ts` and
 * `scripts/use-site.mjs` writes `config/fonts.ts`, which re-exports only the chosen pair.
 * At most two families per pair (storefront-design budget).
 */
export const FONT_PAIRS = {
  editorial: { heading: "Fraunces", body: "Inter", mood: "Warm serif headlines, crisp body" },
  classic: { heading: "Playfair Display", body: "Source Sans 3", mood: "High-contrast fashion serif" },
  luxe: { heading: "Cormorant Garamond", body: "Manrope", mood: "Quiet luxury, jewellery, beauty" },
  modern: { heading: "Space Grotesk", body: "Inter", mood: "Tech, gadgets, streetwear" },
  bold: { heading: "Bricolage Grotesque", body: "DM Sans", mood: "Loud, playful, youthful" },
  friendly: { heading: "Outfit", body: "DM Sans", mood: "Rounded, approachable, kids & home" },
  grotesk: { heading: "Archivo", body: "Archivo", mood: "Neutral, utilitarian, one family" },
  minimal: { heading: "Inter", body: "Inter", mood: "Invisible type, product first" },
} as const;

export type FontPairKey = keyof typeof FONT_PAIRS;
export const FONT_PAIR_KEYS = Object.keys(FONT_PAIRS) as [FontPairKey, ...FontPairKey[]];
