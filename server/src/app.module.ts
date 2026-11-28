import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { getConnectionToken, MongooseModule } from '@nestjs/mongoose';
import { ThrottlerModule } from '@nestjs/throttler';
import type { Connection } from 'mongoose';
import { AppThrottlerGuard } from 'guards/throttler.guard';
import { Env, validateEnv } from './config/env';
import { SiteConfigModule } from './config/site-config.module';
import { assertReplicaSet } from './database/replica-set';
import { HealthController } from './health/health.controller';
import { AccountModule } from './features/account/account.module';
import { AuditModule } from './features/audit/audit.module';
import { AuthModule } from './features/auth/auth.module';
import { MailModule } from './features/mail/mail.module';
import { MediaModule } from './features/media/media.module';
import { SettingsModule } from './features/settings/settings.module';
import { TeamModule } from './features/team/team.module';
import { TwoFactorModule } from './features/two-factor/two-factor.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, validate: validateEnv }),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 100 }],
      // e2e suites sign in many times; never skippable outside NODE_ENV=test.
      skipIf: () =>
        process.env.NODE_ENV === 'test' &&
        process.env.THROTTLE_DISABLED === 'true',
    }),
    MongooseModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) => ({
        uri: config.get('MONGODB_URI', { infer: true }),
      }),
    }),
    SiteConfigModule,
    MailModule,
    AuditModule,
    AuthModule,
    AccountModule,
    TwoFactorModule,
    TeamModule,
    SettingsModule,
    MediaModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: AppThrottlerGuard },
    {
      // Boot fails if the deployment can't run transactions (see database/replica-set.ts).
      provide: 'REPLICA_SET_CHECK',
      inject: [getConnectionToken()],
      useFactory: async (connection: Connection) => {
        await assertReplicaSet(connection);
        return true;
      },
    },
  ],
  controllers: [HealthController],
})
export class AppModule {}
