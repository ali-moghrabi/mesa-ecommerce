/**
 * Local MongoDB for development: a single-node replica set (transactions work, like Atlas),
 * persisted in server/.dev-db so data survives restarts. No Docker or Atlas needed.
 *   npm run dev:db            → prints the MONGODB_URI to use, runs until Ctrl+C
 *   DEV_DB_PORT=27027 (default)
 */
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { MongoMemoryReplSet } from 'mongodb-memory-server';

async function main() {
  const port = Number(process.env.DEV_DB_PORT ?? 27027);
  const dbPath = join(__dirname, '..', '.dev-db');
  mkdirSync(dbPath, { recursive: true });

  const replSet = await MongoMemoryReplSet.create({
    replSet: { count: 1, name: 'rs0' },
    instanceOpts: [{ port, dbPath, storageEngine: 'wiredTiger' }],
  });
  const uri = replSet.getUri('mesa_demo');
  console.log(
    `[dev-db] Replica set ready (data in server/.dev-db)\n\n  MONGODB_URI=${uri}\n`,
  );

  const stop = async () => {
    await replSet.stop({ doCleanup: false });
    process.exit(0);
  };
  process.on('SIGINT', () => void stop());
  process.on('SIGTERM', () => void stop());
}

void main();
