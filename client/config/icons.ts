/** Icon names a config may use (USP strip, highlights). Mapped to lucide icons in components/ui/config-icon.tsx. */
export const ICON_NAMES = [
  "truck",
  "shield-check",
  "rotate-ccw",
  "banknote",
  "gift",
  "sparkles",
  "store",
  "headphones",
  "clock",
  "leaf",
  "package",
  "heart",
  "star",
  "map-pin",
  "credit-card",
  "message-circle",
] as const;

export type IconName = (typeof ICON_NAMES)[number];
