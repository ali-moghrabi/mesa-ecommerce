/**
 * Validates every sites/<slug>/config.json against the storefront schema, then runs the
 * API's own check (../server: npm run check-config), so a config either side rejects fails CI.
 * Usage: npm run check-config [-- <slug>]
 */
import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { configSchema, formatIssues } from "../config/schema";

const sitesDir = join(__dirname, "..", "sites");
const only = process.argv[2];
const sites = (only ? [only] : readdirSync(sitesDir)).filter((s) => existsSync(join(sitesDir, s, "config.json")));

let failed = 0;
console.log("Storefront schema:");
for (const site of sites) {
  try {
    const result = configSchema.safeParse(JSON.parse(readFileSync(join(sitesDir, site, "config.json"), "utf8")));
    if (result.success) console.log(`✓ ${site}`);
    else {
      failed++;
      console.error(`✗ ${site}\n${formatIssues(result.error)}`);
    }
  } catch (error) {
    failed++;
    console.error(`✗ ${site}: ${(error as Error).message}`);
  }
}

const server = join(__dirname, "..", "..", "server");
if (existsSync(join(server, "node_modules"))) {
  console.log("\nAPI schema:");
  const api = spawnSync("npm", ["run", "--silent", "check-config", "--", ...(only ? [only] : [])], {
    cwd: server,
    stdio: "inherit",
    shell: process.platform === "win32",
  });
  if (api.status !== 0) failed++;
} else console.warn("\n(skipped the API check: run npm install in ../server)");

process.exit(failed > 0 || sites.length === 0 ? 1 : 0);
