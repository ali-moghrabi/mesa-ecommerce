import { z } from 'zod';

/**
 * API environment (mesa-template's variables, minus restaurant-only ones). Milestones add theirs.
 * Shop name, colour, address and timezone come from the site config (SITE_CONFIG_PATH), not env.
 */
const secret = z.string().min(32, 'Use at least 32 random characters');

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(8000),
  MONGODB_URI: z
    .string()
    .refine(
      (v) => /^mongodb(\+srv)?:\/\//.test(v),
      'Must be a MongoDB URI (mongodb:// or mongodb+srv://)',
    ),
  CLIENT_ORIGIN: z.string().min(1).default('http://localhost:3000'),
  COOKIE_DOMAIN: z.string().optional(),
  COOKIE_SECRET: secret,
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
  INTERNAL_PROXY_SECRET: secret.optional(),
  SHOW_CLIENT_IP: z.enum(['true', 'false']).optional(),
  /** Path to the shop's config.json, e.g. ../client/sites/<slug>/config.json */
  SITE_CONFIG_PATH: z.string().min(1, 'Point it at sites/<slug>/config.json'),

  // Auth and 2FA (same as mesa-template)
  JWT_ACCESS_SECRET: secret,
  JWT_REFRESH_SECRET: secret,
  MFA_ENCRYPTION_KEY: secret,
  MFA_REQUIRED_ROLES: z.string().optional(),
  MFA_ISSUER: z.string().max(40).optional(),
  PASSWORD_BREACH_CHECK: z.enum(['on', 'off']).optional(),
  GOOGLE_CLIENT_ID: z.string().optional(),
  GOOGLE_CLIENT_SECRET: z.string().optional(),
  /** Country calling code for local phone numbers. Default 961 (Lebanon). */
  PHONE_COUNTRY_CODE: z
    .string()
    .regex(/^(\+?\d{1,3})?$/, 'A country calling code, like 961')
    .optional(),

  // Media (shared S3 bucket, one prefix per shop)
  AWS_REGION: z.string().min(1),
  AWS_ACCESS_KEY_ID: z.string().optional(),
  AWS_SECRET_ACCESS_KEY: z.string().optional(),
  S3_BUCKET: z.string().min(1),
  S3_KEY_PREFIX: z.string().optional(),
  MEDIA_BASE_URL: z.url(),

  // Mail
  SMTP_HOST: z.string().optional(),
  SMTP_PORT: z.string().optional(),
  SMTP_USER: z.string().optional(),
  SMTP_PASS: z.string().optional(),
  MAIL_FROM: z.string().optional(),
  /** Public storefront URL used in emails; defaults to the site config's seo.siteUrl. */
  WEB_URL: z.string().optional(),
  BRAND_LOGO_URL: z.string().optional(),
  API_PUBLIC_URL: z.string().optional(),
});

export type Env = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): Env {
  const result = envSchema.safeParse(config);
  if (!result.success) {
    const issues = result.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(`Invalid environment variables:\n${issues}`);
  }
  const env = result.data;
  if (env.NODE_ENV === 'production') {
    if (/(^|,)\s*customer\s*(,|$)/i.test(env.MFA_REQUIRED_ROLES ?? ''))
      console.warn(
        '[env] MFA_REQUIRED_ROLES lists "customer": ignored. Shoppers choose two-step sign-in themselves in their account settings.',
      );
    if (env.MFA_REQUIRED_ROLES?.trim().toLowerCase() === 'none')
      console.warn(
        '[env] MFA_REQUIRED_ROLES=none: the admin panel opens without two-step sign-in. Only use this for a public demo.',
      );
    if (!env.INTERNAL_PROXY_SECRET)
      console.warn(
        '[env] INTERNAL_PROXY_SECRET is not set: visitors may share one rate limit (see the setup notes).',
      );
  }
  const secrets = [
    env.JWT_ACCESS_SECRET,
    env.JWT_REFRESH_SECRET,
    env.COOKIE_SECRET,
    env.MFA_ENCRYPTION_KEY,
  ];
  if (new Set(secrets).size !== secrets.length)
    throw new Error(
      'Invalid environment variables:\n  - JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, COOKIE_SECRET and MFA_ENCRYPTION_KEY must all be different',
    );
  return env;
}
