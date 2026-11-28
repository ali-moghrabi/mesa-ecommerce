import type { Connection } from 'mongoose';

/**
 * Order placement uses multi-document transactions (SPEC §8.2), which need a replica set.
 * Atlas clusters always are one; a bare local `mongod` is not. Fail at boot, not at the first order.
 */
export async function assertReplicaSet(connection: Connection): Promise<void> {
  const db = connection.db;
  if (!db) throw new Error('[MESA] MongoDB is not connected');
  const hello = await db.admin().command({ hello: 1 });
  const isReplicaSet = typeof hello.setName === 'string';
  const isSharded = hello.msg === 'isdbgrid';
  if (!isReplicaSet && !isSharded)
    throw new Error(
      '[MESA] MongoDB must be a replica set (transactions are required). Use Atlas, or start mongod with --replSet and run rs.initiate().',
    );
}
