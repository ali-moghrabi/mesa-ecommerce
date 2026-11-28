import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import {
  formatIssues,
  serverSiteConfigSchema,
  type ServerSiteConfig,
} from './site-config.schema';

/**
 * Loads and validates the shop's config.json. Called once at boot (SiteConfigModule):
 * a missing or invalid config stops the API from starting, with a readable list of problems.
 */
export function loadSiteConfig(path: string): ServerSiteConfig {
  const file = resolve(path);
  let raw: unknown;
  try {
    raw = JSON.parse(readFileSync(file, 'utf8'));
  } catch (error) {
    throw new Error(
      `[MESA] Can't read the site config at ${file}: ${(error as Error).message}`,
    );
  }
  const result = serverSiteConfigSchema.safeParse(raw);
  if (!result.success)
    throw new Error(
      `[MESA] Invalid site config (${file}):\n${formatIssues(result.error)}`,
    );
  return result.data;
}

/** Injection token for the validated site config. */
export const SITE_CONFIG = Symbol('SITE_CONFIG');
