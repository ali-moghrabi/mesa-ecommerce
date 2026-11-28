/**
 * Validates every ../client/sites/<slug>/config.json against the API's schema.
 * Run with the client's `npm run check-config` in CI so a config one side rejects can't ship.
 * Usage: npm run check-config [-- <slug>]
 */
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { loadSiteConfig } from '../src/config/site-config';

const sitesDir =
  process.env.SITES_PATH ?? join(__dirname, '..', '..', 'client', 'sites');
const only = process.argv[2];
const sites = (only ? [only] : readdirSync(sitesDir)).filter((s) =>
  existsSync(join(sitesDir, s, 'config.json')),
);

let failed = 0;
for (const site of sites) {
  try {
    loadSiteConfig(join(sitesDir, site, 'config.json'));
    console.log(`✓ ${site}`);
  } catch (error) {
    failed++;
    console.error(`✗ ${site}\n${(error as Error).message}`);
  }
}
if (sites.length === 0) console.error(`No sites found in ${sitesDir}`);
process.exit(failed > 0 || sites.length === 0 ? 1 : 0);
