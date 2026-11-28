import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from './env';
import { loadSiteConfig, SITE_CONFIG } from './site-config';

/** Provides the validated shop config app-wide: `@Inject(SITE_CONFIG) cfg: ServerSiteConfig`. */
@Global()
@Module({
  providers: [
    {
      provide: SITE_CONFIG,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>) =>
        loadSiteConfig(config.get('SITE_CONFIG_PATH', { infer: true })),
    },
  ],
  exports: [SITE_CONFIG],
})
export class SiteConfigModule {}
