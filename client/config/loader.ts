import "server-only";

import rawConfig from "./config.json";
import { configSchema, formatIssues, type SiteConfig } from "./schema";

let cached: SiteConfig | null = null;

/** The current shop's config (copied from sites/<MESA_SITE>/ by scripts/use-site.mjs). */
export function getConfig(): SiteConfig {
  if (cached) return cached;

  const result = configSchema.safeParse(rawConfig);
  if (!result.success) throw new Error(`[MESA] Invalid config.json:\n${formatIssues(result.error)}`);

  cached = result.data;
  return cached;
}
