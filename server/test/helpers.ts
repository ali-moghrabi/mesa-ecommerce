import { join } from 'node:path';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { Model } from 'mongoose';

export const SITE = join(
  __dirname,
  '..',
  '..',
  'client',
  'sites',
  'demo',
  'config.json',
);

/** Valid env for every suite (secrets must differ from each other). */
export const baseEnv = {
  NODE_ENV: 'test',
  CLIENT_ORIGIN: 'http://localhost:3000',
  SITE_CONFIG_PATH: SITE,
  COOKIE_SECRET: 'c'.repeat(40),
  JWT_ACCESS_SECRET: 'a'.repeat(40),
  JWT_REFRESH_SECRET: 'r'.repeat(40),
  MFA_ENCRYPTION_KEY: 'm'.repeat(40),
  PASSWORD_BREACH_CHECK: 'off',
  AWS_REGION: 'eu-west-1',
  S3_BUCKET: 'mesa-test',
  MEDIA_BASE_URL: 'https://media.example.test',
  // The throttler would otherwise trip across one suite's many logins.
  THROTTLE_DISABLED: 'true',
};

export type SentMail = { to: string; subject: string; text: string };

export type Booted = {
  app: NestExpressApplication;
  /** Emails "sent" during the test (MailService.send is stubbed). */
  mail: SentMail[];
  /** A Mongoose model of the booted app, by schema class name ("User", "AuditLog"…). */
  model: <T = unknown>(name: string) => Model<T>;
};

type Modules = {
  Test: typeof import('@nestjs/testing').Test;
  AppModule: typeof import('../src/app.module').AppModule;
  setupApp: typeof import('../src/setup-app').setupApp;
  MailService: typeof import('../src/features/mail/mail.service').MailService;
  getModelToken: typeof import('@nestjs/mongoose').getModelToken;
  mongoose: typeof import('mongoose');
};

/**
 * Boots the real AppModule + HTTP pipeline against the given env.
 *
 * ConfigModule.forRoot() validates the env when app.module is first imported. Jest gives each
 * test file its own module registry, so the first boot in a file sees that file's env.
 * `isolate: true` loads a fresh copy (jest.isolateModules) so a later boot re-validates: use it
 * only for boots that are expected to FAIL. An isolated app is not fully usable: Nest loads
 * class-transformer lazily from the main registry, so nested DTOs would lose their metadata.
 */
export async function boot(
  env: Record<string, string>,
  { isolate = false }: { isolate?: boolean } = {},
): Promise<Booted> {
  Object.assign(process.env, env);
  let m!: Modules;
  const load = () => {
    /* eslint-disable @typescript-eslint/no-require-imports */
    m = {
      Test: (require('@nestjs/testing') as typeof import('@nestjs/testing'))
        .Test,
      AppModule: (
        require('../src/app.module') as typeof import('../src/app.module')
      ).AppModule,
      setupApp: (
        require('../src/setup-app') as typeof import('../src/setup-app')
      ).setupApp,
      MailService: (
        require('../src/features/mail/mail.service') as typeof import('../src/features/mail/mail.service')
      ).MailService,
      getModelToken: (
        require('@nestjs/mongoose') as typeof import('@nestjs/mongoose')
      ).getModelToken,
      // The same mongoose instance @nestjs/mongoose uses (isolated registry or not).
      mongoose: require('mongoose') as typeof import('mongoose'),
    };
    /* eslint-enable @typescript-eslint/no-require-imports */
  };
  if (isolate) jest.isolateModules(load);
  else load();

  let app: NestExpressApplication;
  try {
    const moduleRef = await m.Test.createTestingModule({
      imports: [m.AppModule],
    }).compile();
    app = moduleRef.createNestApplication<NestExpressApplication>({
      logger: false,
    });
    m.setupApp(app);
    await app.init();
  } catch (error) {
    // A failed boot never returns an app to close: drop its DB connections here.
    await m.mongoose.disconnect();
    throw error;
  }

  const mail: SentMail[] = [];
  jest.spyOn(app.get(m.MailService), 'send').mockImplementation((to, email) => {
    mail.push({ to, subject: email.subject, text: email.text });
    return Promise.resolve();
  });

  return {
    app,
    mail,
    model: <T>(name: string) => app.get<Model<T>>(m.getModelToken(name)),
  };
}

/** Waits until `check` is truthy (for fire-and-forget work like the sign-up email). */
export async function until<T>(
  check: () => T | undefined | null | false,
  ms = 3000,
): Promise<T> {
  const end = Date.now() + ms;
  for (;;) {
    const value = check();
    if (value) return value;
    if (Date.now() > end) throw new Error('Timed out waiting');
    await new Promise((r) => setTimeout(r, 20));
  }
}
