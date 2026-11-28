/**
 * Money on the client is display-only: the API computes every amount that gets charged.
 * Amounts are integers in minor units (cents). Never store or send floats.
 */

export const PRICE_UNIT = 100;

/** Major units (12.5) → minor units (1250). Rounds half away from zero to kill float noise. */
export function toMinor(major: number, unit = PRICE_UNIT): number {
  if (!Number.isFinite(major)) throw new RangeError(`Not a finite amount: ${major}`);
  const scaled = Math.abs(major) * unit;
  const rounded = Math.round(Number(scaled.toPrecision(15)));
  return major < 0 ? -rounded : rounded;
}

export function fromMinor(minor: number, unit = PRICE_UNIT): number {
  if (!Number.isInteger(minor)) throw new RangeError(`Minor units must be an integer: ${minor}`);
  return minor / unit;
}

type FormatOptions = {
  currency: string;
  locale?: string;
  /** Drop ".00" on whole amounts ($45 instead of $45.00). */
  trimZeros?: boolean;
};

export function formatMoney(
  minor: number,
  { currency, locale = "en-US", trimZeros = true }: FormatOptions,
): string {
  const major = fromMinor(minor);
  const whole = Number.isInteger(major);
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: trimZeros && whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(major);
}

/**
 * Secondary-currency display (e.g. LBP): `minor` in the primary currency × rate,
 * rounded to `roundTo` (e.g. 1,000 LBP). Shown as "≈ 4,050,000 LBP".
 */
export function formatSecondary(
  minor: number,
  { code, rate, roundTo, locale = "en-US" }: { code: string; rate: number; roundTo: number; locale?: string },
): string {
  const raw = fromMinor(minor) * rate;
  const rounded = Math.round(raw / roundTo) * roundTo;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: 0 }).format(rounded)} ${code}`;
}

/** Whole-percent saving between a compare-at price and the price; 0 when not a real discount. */
export function percentOff(price: number, compareAt?: number | null): number {
  if (!compareAt || compareAt <= price) return 0;
  return Math.round(((compareAt - price) / compareAt) * 100);
}
