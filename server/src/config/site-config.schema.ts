import { z } from 'zod';
import { toMinor } from 'lib/money';

/**
 * The part of the shop's config.json the API depends on (currency, pricing, inventory,
 * checkout, shipping, invoices, features, timezone). The client validates the whole file
 * with its own schema; unknown keys are ignored here. Money: major units in → minor units out.
 */

const kebab = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'Use kebab-case');

const money = z
  .number()
  .min(0)
  .max(1_000_000)
  .refine(
    (v) => Number.isInteger(Math.round(v * 100 * 1e6) / 1e6),
    'Use at most 2 decimals',
  )
  .transform(toMinor);

const isValidTimezone = (tz: string) => {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

const range = (max: number) =>
  z
    .tuple([z.number().int().min(0).max(max), z.number().int().min(0).max(max)])
    .refine(([a, b]) => a <= b, 'The first number must be the smaller one');

export const PAYMENT_METHODS = ['cod', 'transfer', 'whish'] as const;

const zone = z.object({
  id: kebab,
  name: z.string().trim().min(1),
  fee: money,
  freeOver: money.optional(),
  minimumOrder: money.optional(),
  etaDays: range(60),
  isActive: z.boolean().default(true),
});

export const serverSiteConfigSchema = z
  .looseObject({
    id: kebab,
    // Used by emails (mail layout) and the admin shell.
    brand: z.looseObject({ name: z.string().trim().min(1) }),
    theme: z.looseObject({
      colors: z.looseObject({
        light: z.looseObject({
          primary: z.string().regex(/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/),
        }),
      }),
    }),
    seo: z.looseObject({ siteUrl: z.url() }),
    business: z.looseObject({
      address: z.looseObject({
        street: z.string(),
        city: z.string(),
        country: z.string(),
      }),
      timezone: z.string().refine(isValidTimezone, 'Not a valid IANA timezone'),
      legal: z.looseObject({
        companyName: z.string().min(1),
        vatNumber: z.string().optional(),
      }),
    }),
    currency: z.looseObject({
      primary: z.looseObject({ code: z.string().regex(/^[A-Z]{3}$/) }),
      secondary: z
        .looseObject({
          enabled: z.boolean(),
          code: z.string().regex(/^[A-Z]{3}$/),
          initialRate: z.number().positive(),
          roundTo: z.number().int().positive(),
        })
        .optional(),
    }),
    pricing: z.looseObject({
      vat: z.object({ rate: z.number().min(0).max(1), included: z.boolean() }),
    }),
    inventory: z
      .looseObject({
        defaultPolicy: z
          .enum(['deny', 'continue', 'untracked'])
          .default('deny'),
        lowStockAt: z.number().int().min(0).default(3),
      })
      .prefault({}),
    checkout: z.looseObject({
      guestCheckout: z.boolean().default(true),
      orderNumberPrefix: z
        .string()
        .regex(/^[A-Z]{0,4}$/)
        .default(''),
      payments: z.looseObject({
        methods: z.array(z.enum(PAYMENT_METHODS)).min(1),
        transfer: z
          .looseObject({
            instructions: z.array(z.string().min(1)).min(1),
            holdHours: z.number().int().min(1).max(168).default(48),
            reminderHours: z.number().int().min(1).max(167).default(24),
          })
          .optional(),
        onlineHoldMinutes: z.number().int().min(5).max(240).default(30),
      }),
      cod: z
        .looseObject({
          maxOrderTotal: money,
          maxOpenPerPhone: z.number().int().min(1).max(20).default(2),
          requireConfirmation: z.boolean().default(true),
        })
        .optional(),
    }),
    shipping: z.looseObject({
      delivery: z
        .looseObject({
          zones: z.array(zone).min(1),
          defaultFreeOver: money.optional(),
        })
        .optional(),
      pickup: z
        .looseObject({ address: z.string().min(1), etaHours: range(720) })
        .optional(),
    }),
    invoices: z
      .looseObject({
        prefix: z
          .string()
          .regex(/^[A-Z]{2,5}$/)
          .default('INV'),
        yearlyReset: z.boolean().default(true),
      })
      .prefault({}),
    features: z
      .looseObject({
        wishlist: z.boolean().default(true),
        reviews: z.boolean().default(true),
        backInStock: z.boolean().default(true),
        whatsappOrder: z.boolean().default(false),
        newsletter: z.boolean().default(false),
      })
      .prefault({}),
  })
  .superRefine((cfg, ctx) => {
    const add = (path: (string | number)[], message: string) =>
      ctx.addIssue({ code: 'custom', path, message });
    const methods = cfg.checkout.payments.methods;
    if (new Set(methods).size !== methods.length)
      add(['checkout', 'payments', 'methods'], 'Each payment method only once');
    if (methods.includes('transfer') && !cfg.checkout.payments.transfer)
      add(
        ['checkout', 'payments', 'transfer'],
        '"transfer" needs checkout.payments.transfer',
      );
    if (methods.includes('cod') && !cfg.checkout.cod)
      add(['checkout', 'cod'], '"cod" needs checkout.cod');
    if (cfg.checkout.cod && cfg.checkout.cod.maxOrderTotal <= 0)
      add(
        ['checkout', 'cod', 'maxOrderTotal'],
        'maxOrderTotal must be greater than 0',
      );
    if (!cfg.shipping.delivery && !cfg.shipping.pickup)
      add(['shipping'], 'Add at least one shipping method: delivery or pickup');
    const ids = new Set<string>();
    cfg.shipping.delivery?.zones.forEach((z, i) => {
      if (ids.has(z.id))
        add(
          ['shipping', 'delivery', 'zones', i, 'id'],
          `Duplicate zone id "${z.id}"`,
        );
      ids.add(z.id);
    });
  });

export type ServerSiteConfig = z.infer<typeof serverSiteConfigSchema>;

export function formatIssues(error: z.ZodError): string {
  return error.issues
    .map((i) => `  - ${i.path.join('.') || '(root)'}: ${i.message}`)
    .join('\n');
}
