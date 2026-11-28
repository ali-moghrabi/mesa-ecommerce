import { join } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { MongoMemoryReplSet, MongoMemoryServer } from 'mongodb-memory-server';
import request from 'supertest';
import { baseEnv, boot } from './helpers';

describe('API boot + health (e2e)', () => {
  let replSet: MongoMemoryReplSet;
  let app: NestExpressApplication;

  beforeAll(async () => {
    // A real single-node replica set, so transactions behave as on Atlas.
    replSet = await MongoMemoryReplSet.create({ replSet: { count: 1 } });
    ({ app } = await boot({
      ...baseEnv,
      MONGODB_URI: replSet.getUri('mesa_test'),
    }));
  });

  afterAll(async () => {
    await app?.close();
    await replSet?.stop();
  });

  it('GET /api/health → 200 with db up and the site id', async () => {
    const res = await request(app.getHttpServer())
      .get('/api/health')
      .expect(200);
    expect(res.body).toMatchObject({ status: 'ok', db: 'up', site: 'demo' });
    expect(res.headers['cache-control']).toBe('no-store');
  });

  it('sets security headers (helmet)', async () => {
    const res = await request(app.getHttpServer()).get('/api/health');
    expect(res.headers['x-content-type-options']).toBe('nosniff');
  });

  it('unknown routes are 404 under /api/v1', async () => {
    await request(app.getHttpServer()).get('/api/v1/nope').expect(404);
  });

  it('refuses to boot with an invalid site config', async () => {
    await expect(
      boot(
        {
          ...baseEnv,
          MONGODB_URI: replSet.getUri('mesa_test_bad'),
          SITE_CONFIG_PATH: join(__dirname, 'fixtures', 'invalid-config.json'),
        },
        { isolate: true },
      ),
    ).rejects.toThrow(/Invalid site config[\s\S]*shipping/);
  });

  it('refuses to boot with an invalid env', async () => {
    await expect(
      boot(
        {
          ...baseEnv,
          MONGODB_URI: 'postgres://nope',
          COOKIE_SECRET: 'short',
        },
        { isolate: true },
      ),
    ).rejects.toThrow(/Invalid environment variables/);
  });

  it('refuses to boot without a replica set', async () => {
    const standalone = await MongoMemoryServer.create();
    try {
      await expect(
        boot(
          {
            ...baseEnv,
            MONGODB_URI: standalone.getUri('mesa_test_standalone'),
          },
          { isolate: true },
        ),
      ).rejects.toThrow(/must be a replica set/);
    } finally {
      await standalone.stop();
    }
  });
});
