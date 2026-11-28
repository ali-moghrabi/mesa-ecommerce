import type { ConfigService } from '@nestjs/config';
import type { Env } from 'src/config/env';
import type { ServerSiteConfig } from 'src/config/site-config.schema';

export type Brand = {
  name: string;
  color: string;
  logoUrl?: string;
  address?: string;
  webUrl: string;
  timezone: string;
};

export type SmtpSettings = {
  host: string;
  port: number;
  secure: boolean;
  auth?: { user: string; pass: string };
};

type Config = ConfigService<Env, true>;

const read = (config: Config, key: keyof Env): string | undefined => {
  const value: unknown = config.get(key, { infer: true });
  return typeof value === 'string' && value.trim() ? value.trim() : undefined;
};

export function smtpSettings(config: Config): SmtpSettings | null {
  const host = read(config, 'SMTP_HOST');
  if (!host) return null;
  const port = Number(read(config, 'SMTP_PORT') ?? 587);
  const user = read(config, 'SMTP_USER');
  return {
    host,
    port,
    secure: port === 465,
    auth: user ? { user, pass: read(config, 'SMTP_PASS') ?? '' } : undefined,
  };
}

/** Brand for emails: from the shop config; WEB_URL and BRAND_LOGO_URL env can override. */
export function brandSettings(config: Config, site: ServerSiteConfig): Brand {
  const color = site.theme.colors.light.primary;
  const { street, city } = site.business.address;
  return {
    name: site.brand.name,
    color: /^#[0-9a-f]{6}$/i.test(color) ? color : '#111111',
    logoUrl: read(config, 'BRAND_LOGO_URL'),
    address: `${street}, ${city}`,
    webUrl: (read(config, 'WEB_URL') ?? site.seo.siteUrl).replace(/\/+$/, ''),
    timezone: site.business.timezone,
  };
}

export const mailFrom = (config: Config, site: ServerSiteConfig) =>
  read(config, 'MAIL_FROM') ?? `${site.brand.name} <no-reply@localhost>`;
