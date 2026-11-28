import "server-only";

import { cacheLife, cacheTag } from "next/cache";
import { getConfig } from "@/config/loader";
import type { OpeningHours } from "@/lib/opening-hours";
import type { SecondaryCurrency } from "@/components/ui/price";

/**
 * Shop settings the storefront shows, read from the public API and cached (Cache Components).
 * Admin saves call updateTag(...) on these tags so the change shows on the next request.
 */
export const EXCHANGE_RATE_TAG = "settings:exchange-rate";
export const PICKUP_HOURS_TAG = "settings:pickup-hours";

const apiBase = () => (process.env.API_URL ?? process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/+$/, "");

async function getPublic<T>(path: string): Promise<T | undefined> {
  const base = apiBase();
  if (!base) return undefined;
  try {
    const response = await fetch(`${base}${path}`, { signal: AbortSignal.timeout(4_000) });
    if (response.ok) return (await response.json()) as T;
    console.error(`[settings] GET ${path} answered ${response.status}`);
  } catch (error) {
    console.error(`[settings] GET ${path} failed, using config.json:`, error);
  }
  return undefined;
}

/** The secondary-currency display (LBP line). Falls back to config.json's initialRate when the API is down. */
export async function getExchangeRate(): Promise<SecondaryCurrency | null> {
  "use cache";
  cacheTag(EXCHANGE_RATE_TAG);
  cacheLife("hours");

  const secondary = getConfig().currency.secondary;
  if (!secondary?.enabled) return null;
  const live = await getPublic<SecondaryCurrency | null>("/settings/exchange-rate");
  return live ?? { code: secondary.code, rate: secondary.initialRate, roundTo: secondary.roundTo };
}

/** Store pickup hours (null until an admin sets them). */
export async function getPickupHours(): Promise<OpeningHours | null> {
  "use cache";
  cacheTag(PICKUP_HOURS_TAG);
  cacheLife("hours");

  return (await getPublic<{ hours: OpeningHours | null }>("/settings/pickup-hours"))?.hours ?? null;
}
