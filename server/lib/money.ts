/**
 * Money: integers in minor units (cents) everywhere. Floats exist only at the edges
 * (config.json major units, gateway payloads) and are converted here.
 */

export const PRICE_UNIT = 100;

export const MAX_PRICE = 1_000_000 * PRICE_UNIT;

/** Major (12.5) → minor (1250). Rounds half away from zero and strips float noise (0.1 * 3). */
export function toMinor(major: number): number {
  if (!Number.isFinite(major))
    throw new RangeError(`Not a finite amount: ${major}`);
  const scaled = Number((Math.abs(major) * PRICE_UNIT).toPrecision(15));
  const rounded = Math.round(scaled);
  return major < 0 ? -rounded : rounded;
}

export function fromMinor(minor: number): number {
  if (!Number.isInteger(minor))
    throw new RangeError(`Minor units must be an integer: ${minor}`);
  return minor / PRICE_UNIT;
}

export const isMinor = (v: unknown): v is number =>
  typeof v === 'number' && Number.isSafeInteger(v);
