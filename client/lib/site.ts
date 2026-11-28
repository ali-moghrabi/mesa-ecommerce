import "server-only";

import { getConfig } from "@/config/loader";
import type { SecondaryCurrency } from "@/components/ui/price";
import { getExchangeRate } from "@/lib/shop-settings";

/** Currency display settings for price components: the live rate set in the admin (cached). */
export async function currencyDisplay(): Promise<{ currency: string; secondary: SecondaryCurrency | null }> {
  return { currency: getConfig().currency.primary.code, secondary: await getExchangeRate() };
}

/** Public asset path from a config imagePath ("site/hero.svg" → "/site/hero.svg"). */
export const asset = (path: string) => `/${path}`;
