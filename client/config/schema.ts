import { z } from "zod";
import { contrast } from "./color";
import { FONT_PAIR_KEYS } from "./font-pairs";
import { ICON_NAMES } from "./icons";
import { toMinor } from "@/lib/money";

/**
 * Site config for one MESA E-commerce shop (SPEC §15).
 * Layout and rules live here; catalog and marketing data live in the DB.
 * Money is written in MAJOR units (45.5 = $45.50) and comes out of the schema in MINOR units.
 */

// ───────────────────────── primitives ─────────────────────────

const obj = <T extends z.ZodRawShape>(shape: T) => z.object(shape).strict();

const text = z.string().trim().min(1, "Cannot be empty");

const kebab = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use kebab-case, e.g. summer-sale");

const hexColor = z
  .string()
  .regex(/^#([0-9a-fA-F]{6}|[0-9a-fA-F]{3})$/, "Must be a hex color like #B4532A");

const imagePath = z
  .string()
  .min(1)
  .refine(
    (v) => !/^([a-z]+:)?\/\//i.test(v) && !v.startsWith("/"),
    "Use a path relative to the site's public folder (no leading / and no http)",
  )
  .refine((v) => !v.includes(".."), "'..' is not allowed in paths");

const href = z
  .string()
  .min(1)
  .refine((v) => /^(\/|#|https?:\/\/|mailto:|tel:)/.test(v), "Must start with /, #, http(s)://, mailto: or tel:");

const cta = obj({ label: text, href });

const currencyCode = z.string().regex(/^[A-Z]{3}$/, "Use a 3-letter ISO code like USD");

const phone = z.string().regex(/^\+?[\d\s().-]{6,20}$/, "Invalid phone number");

const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD");

const isValidTimezone = (tz: string) => {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
};

const emptyOr = (re: RegExp, msg: string) => z.union([z.literal(""), z.string().regex(re, msg)]);

/** Major units in config → integer minor units after parsing. Max two decimals. */
const money = z
  .number()
  .min(0)
  .max(1_000_000)
  .refine((v) => Number.isInteger(Math.round(v * 100 * 1e6) / 1e6), "Use at most 2 decimals, e.g. 4.5")
  .transform((v) => toMinor(v));

const uniqueIds =
  <T extends { id: string }>(label: string) =>
  (items: T[], ctx: z.RefinementCtx) => {
    const seen = new Set<string>();
    items.forEach((item, i) => {
      if (seen.has(item.id))
        ctx.addIssue({ code: "custom", path: [i, "id"], message: `Duplicate ${label} id "${item.id}"` });
      seen.add(item.id);
    });
  };

const icon = z.enum(ICON_NAMES, {
  error: () => `Unknown icon. Use one of: ${ICON_NAMES.join(", ")}`,
});

// ───────────────────────── brand & theme ─────────────────────────

const brand = obj({
  name: text,
  tagline: text,
  logo: obj({ light: imagePath, dark: imagePath.optional() }).optional(),
  /** Shown instead of a logo image when there is none, and in tight spots. */
  wordmark: text.max(24).optional(),
  description: text.optional(),
  favicon: imagePath.optional(),
});

const colorSet = obj({
  /** Buttons, links, focus ring. */
  primary: hexColor,
  /** The one strong accent: sale badges, highlights. */
  accent: hexColor,
  background: hexColor,
  text: hexColor,
  /** Secondary text (captions, meta). */
  muted: hexColor,
  /** Optional surface for cards and inputs; derived from background/text when absent. */
  surface: hexColor.optional(),
  border: hexColor.optional(),
}).superRefine((c, ctx) => {
  if (contrast(c.text, c.background) < 4.5)
    ctx.addIssue({ code: "custom", path: ["text"], message: "Text vs background contrast is below 4.5:1 (WCAG AA)" });
  if (contrast(c.muted, c.background) < 4.5)
    ctx.addIssue({ code: "custom", path: ["muted"], message: "Muted text vs background contrast is below 4.5:1 (WCAG AA)" });
  if (contrast(c.primary, c.background) < 3)
    ctx.addIssue({ code: "custom", path: ["primary"], message: "Primary vs background contrast is below 3:1 (buttons and links would be hard to see)" });
});

const theme = obj({
  mode: z.enum(["light", "dark", "both"]),
  colors: obj({ light: colorSet, dark: colorSet.optional() }),
  fonts: obj({
    pair: z.enum(FONT_PAIR_KEYS, { error: () => `Use one of: ${FONT_PAIR_KEYS.join(", ")}` }),
    headingCase: z.enum(["normal", "uppercase"]).default("normal"),
    headingTracking: z.enum(["tight", "normal", "wide"]).default("tight"),
  }),
  radius: z.enum(["sharp", "soft", "round"]),
  buttonShape: z.enum(["match", "pill"]).default("match"),
  buttonStyle: z.enum(["solid", "outline"]).default("solid"),
  shadow: z.enum(["none", "soft", "strong"]).default("soft"),
  density: z.enum(["compact", "comfortable", "airy"]).default("comfortable"),
}).superRefine((t, ctx) => {
  if ((t.mode === "dark" || t.mode === "both") && !t.colors.dark)
    ctx.addIssue({ code: "custom", path: ["colors", "dark"], message: `mode "${t.mode}" requires a dark color set` });
});

// ───────────────────────── layout ─────────────────────────

const navLink = obj({ label: text, href });

const layout = obj({
  navbar: obj({
    variant: z.enum(["classic", "centered", "minimal"]),
    sticky: z.boolean(),
    /** Navbar floats transparently over a full-bleed hero on the home page. */
    overHero: z.boolean().default(false),
    links: z.array(navLink).max(8, "Keep the navbar to 8 links or fewer").default([]),
  }),
  footer: obj({
    variant: z.enum(["columns", "minimal", "centered"]),
    blurb: text.optional(),
    copyright: text.optional(),
    columns: z
      .array(obj({ title: text, links: z.array(navLink).min(1) }))
      .max(4)
      .default([]),
  }),
  announcementBar: obj({
    enabled: z.boolean(),
    messages: z.array(text).max(5).default([]),
    link: cta.optional(),
  }).superRefine((a, ctx) => {
    if (a.enabled && a.messages.length === 0)
      ctx.addIssue({ code: "custom", path: ["messages"], message: "Add at least one message when the bar is enabled" });
  }),
  promoPopup: obj({
    enabled: z.boolean(),
    title: text,
    body: text,
    image: imagePath.optional(),
    delaySeconds: z.number().int().min(0).max(120),
  }).optional(),
});

// ───────────────────────── sections ─────────────────────────

export const SECTION_VARIANTS = {
  hero: ["fullscreen", "video", "slider", "split"],
  productRail: ["grid", "carousel", "featured-large"],
  collectionTiles: ["grid", "carousel", "mosaic"],
  brandStrip: ["logos", "marquee"],
  promoBanner: ["split", "full", "countdown"],
  uspStrip: ["icons", "inline"],
  reviews: ["carousel", "grid"],
  about: ["split", "stacked"],
  faq: ["accordion", "columns"],
  newsletter: ["simple", "split"],
  photoReel: ["marquee", "polaroids"],
  gallery: ["masonry", "grid"],
  contact: ["split", "simple"],
  marquee: ["ribbon", "outline"],
  stats: ["inline", "cards"],
  pageHeader: ["image", "simple"],
} as const;

export type SectionType = keyof typeof SECTION_VARIANTS;

const railSource = z
  .string()
  .regex(
    /^((collection|category|brand):[a-z0-9]+(-[a-z0-9]+)*|new|bestsellers|on-sale)$/,
    'Use collection:<slug>, category:<slug>, brand:<slug>, "new", "bestsellers" or "on-sale"',
  );

const SECTION_PROPS = {
  hero: obj({
    eyebrow: text.optional(),
    title: text.max(90),
    subtitle: text.max(220).optional(),
    image: imagePath.optional(),
    imageAlt: text.optional(),
    video: imagePath.optional(),
    cta: cta.optional(),
    secondaryCta: cta.optional(),
    align: z.enum(["start", "center"]).default("start"),
  }),
  productRail: obj({
    title: text,
    subtitle: text.optional(),
    source: railSource,
    limit: z.number().int().min(2).max(24).default(8),
    cta: cta.optional(),
  }),
  collectionTiles: obj({ title: text.optional(), collectionSlugs: z.array(kebab).min(1).max(12) }),
  brandStrip: obj({ title: text.optional(), brandSlugs: z.union([z.literal("all"), z.array(kebab).min(1)]) }),
  promoBanner: obj({ placement: kebab }),
  uspStrip: obj({ items: z.array(obj({ icon, title: text.max(40), text: text.max(90).optional() })).min(2).max(6) }),
  reviews: obj({ title: text.optional(), minRating: z.number().int().min(1).max(5).default(4) }),
  about: obj({}),
  faq: obj({ title: text.optional() }),
  newsletter: obj({ title: text, text: text.optional(), buttonLabel: text.default("Subscribe") }),
  photoReel: obj({ title: text.optional() }),
  gallery: obj({ title: text.optional(), limit: z.number().int().min(3).max(60).default(12) }),
  contact: obj({ title: text.optional() }),
  marquee: obj({ items: z.array(text).min(1).max(12) }),
  stats: obj({}),
  pageHeader: obj({ title: text, subtitle: text.optional(), image: imagePath.optional() }),
} satisfies Record<SectionType, z.ZodType>;

const sectionOf = <T extends SectionType>(type: T) =>
  obj({
    id: kebab,
    type: z.literal(type),
    variant: z.enum(SECTION_VARIANTS[type] as unknown as [string, ...string[]], {
      error: () => `Not a ${type} variant. Allowed: ${SECTION_VARIANTS[type].join(", ")}`,
    }),
    enabled: z.boolean().default(true),
    props: SECTION_PROPS[type] as (typeof SECTION_PROPS)[T],
  });

const section = z.discriminatedUnion("type", [
  sectionOf("hero"),
  sectionOf("productRail"),
  sectionOf("collectionTiles"),
  sectionOf("brandStrip"),
  sectionOf("promoBanner"),
  sectionOf("uspStrip"),
  sectionOf("reviews"),
  sectionOf("about"),
  sectionOf("faq"),
  sectionOf("newsletter"),
  sectionOf("photoReel"),
  sectionOf("gallery"),
  sectionOf("contact"),
  sectionOf("marquee"),
  sectionOf("stats"),
  sectionOf("pageHeader"),
]);

/** Sections whose content comes from `content.<key>` in this config. */
const SECTION_CONTENT: Partial<Record<SectionType, "about" | "stats" | "faqs">> = {
  about: "about",
  stats: "stats",
  faq: "faqs",
};

const page = obj({
  enabled: z.boolean(),
  seo: obj({
    title: text.max(70, "Keep titles under 70 characters"),
    description: text.max(200, "Keep descriptions under 200 characters"),
  }),
  sections: z.array(section),
}).superRefine((p, ctx) => {
  if (p.enabled && p.sections.length === 0)
    ctx.addIssue({ code: "custom", path: ["sections"], message: "An enabled page needs at least one section" });
});

const PAGE_KEYS = ["home", "shop", "about", "contact", "faq", "gallery"] as const;

const pages = obj({
  home: page,
  shop: page.optional(),
  about: page.optional(),
  contact: page.optional(),
  faq: page.optional(),
  gallery: page.optional(),
});

/** Routes that always exist (SPEC §15.1) and can't be disabled. */
const SYSTEM_ROUTES = [
  "products",
  "categories",
  "collections",
  "brands",
  "search",
  "cart",
  "checkout",
  "account",
  "track",
  "legal",
  "sign-in",
  "wishlist",
] as const;

const content = obj({
  about: obj({
    eyebrow: text.optional(),
    title: text,
    body: z.array(text).min(1),
    image: imagePath,
    imageAlt: text.optional(),
    cta: cta.optional(),
  }),
  stats: z.array(obj({ value: text, label: text })).min(1).max(6),
  faqs: z.array(obj({ question: text, answer: text })).min(1),
}).partial();

// ───────────────────────── business ─────────────────────────

const business = obj({
  address: obj({ street: text, city: text, region: text.optional(), country: text }),
  geo: obj({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180) }).optional(),
  phone,
  email: z.email(),
  whatsapp: obj({
    number: z.string().regex(/^\+\d{8,15}$/, "Use international format without spaces, e.g. +96171234567"),
    message: text.optional(),
  }).optional(),
  socials: z
    .array(
      obj({
        platform: z.enum(["instagram", "facebook", "tiktok", "x", "youtube", "linkedin", "pinterest"]),
        url: z.url(),
      }),
    )
    .default([]),
  timezone: z.string().refine(isValidTimezone, "Not a valid IANA timezone, e.g. Asia/Beirut"),
  legal: obj({ companyName: text, vatNumber: text.optional(), registration: text.optional() }),
});

// ───────────────────────── commerce ─────────────────────────

const currency = obj({
  primary: obj({ code: currencyCode }),
  secondary: obj({
    enabled: z.boolean(),
    code: currencyCode,
    /** Units of secondary per 1 primary. The live rate is edited in admin (DB); this seeds it. */
    initialRate: z.number().positive("Rate must be greater than 0"),
    roundTo: z.number().int().positive(),
  }).optional(),
}).superRefine((c, ctx) => {
  const digits = new Intl.NumberFormat("en", { style: "currency", currency: c.primary.code }).resolvedOptions()
    .maximumFractionDigits;
  if (digits !== 2)
    ctx.addIssue({ code: "custom", path: ["primary", "code"], message: "v1 supports charge currencies with 2 decimals (USD, EUR…)" });
  if (c.secondary && c.secondary.code === c.primary.code)
    ctx.addIssue({ code: "custom", path: ["secondary", "code"], message: "Secondary currency must differ from primary" });
});

const pricing = obj({
  vat: obj({ rate: z.number().min(0).max(1, "Use a fraction: 0.11 means 11%"), included: z.boolean() }),
  showCompareAt: z.boolean().default(true),
});

const inventory = obj({
  defaultPolicy: z.enum(["deny", "continue", "untracked"]).default("deny"),
  lowStockAt: z.number().int().min(0).max(1000).default(3),
  /** "Only N left" shows below this count. */
  showLowStockBelow: z.number().int().min(0).max(1000).default(5),
  hideSoldOut: z.boolean().default(false),
});

const catalog = obj({
  pageSize: z.union([z.literal(12), z.literal(24), z.literal(36), z.literal(48)]).default(24),
  defaultSort: z.enum(["featured", "newest", "price-asc", "price-desc", "bestsellers", "rating"]).default("featured"),
  facets: z.array(z.enum(["brand", "options", "price", "inStock", "onSale"])).default(["brand", "options", "price", "inStock"]),
  /** Options rendered as colour swatches instead of text chips. */
  swatchOptions: z.array(text).default(["Color"]),
});

export const PAYMENT_METHODS = ["cod", "transfer", "whish"] as const;

const checkout = obj({
  guestCheckout: z.boolean().default(true),
  orderNumberPrefix: z.string().regex(/^[A-Z]{0,4}$/, "Up to 4 capital letters, e.g. M").default(""),
  payments: obj({
    methods: z
      .array(z.enum(PAYMENT_METHODS))
      .min(1, "Add at least one payment method")
      .refine((m) => new Set(m).size === m.length, "Each payment method only once"),
    transfer: obj({
      instructions: z.array(text).min(1),
      holdHours: z.number().int().min(1).max(168).default(48),
      reminderHours: z.number().int().min(1).max(167).default(24),
    }).optional(),
    onlineHoldMinutes: z.number().int().min(5).max(240).default(30),
  }),
  cod: obj({
    maxOrderTotal: money,
    maxOpenPerPhone: z.number().int().min(1).max(20).default(2),
    requireConfirmation: z.boolean().default(true),
  }).optional(),
});

const etaRange = z
  .tuple([z.number().int().min(0).max(60), z.number().int().min(0).max(60)])
  .refine(([a, b]) => a <= b, "The first number must be the smaller one, e.g. [1, 3]");

const zone = obj({
  id: kebab,
  name: text,
  fee: money,
  freeOver: money.optional(),
  minimumOrder: money.optional(),
  etaDays: etaRange,
  isActive: z.boolean().default(true),
});

const shipping = obj({
  delivery: obj({
    zones: z.array(zone).min(1).superRefine(uniqueIds("zone")),
    defaultFreeOver: money.optional(),
  }).optional(),
  pickup: obj({
    address: text,
    instructions: text.optional(),
    etaHours: z
      .tuple([z.number().int().min(0).max(720), z.number().int().min(0).max(720)])
      .refine(([a, b]) => a <= b, "The first number must be the smaller one"),
  }).optional(),
});

const invoices = obj({
  prefix: z.string().regex(/^[A-Z]{2,5}$/, "2 to 5 capital letters, e.g. INV").default("INV"),
  yearlyReset: z.boolean().default(true),
});

const features = obj({
  wishlist: z.boolean().default(true),
  reviews: z.boolean().default(true),
  backInStock: z.boolean().default(true),
  whatsappOrder: z.boolean().default(false),
  newsletter: z.boolean().default(false),
  cookieBanner: z.boolean().default(true),
});

const productPage = obj({
  gallery: z.enum(["thumbs-left", "thumbs-below", "stacked"]).default("thumbs-below"),
  sticky: z.boolean().default(true),
  showSku: z.boolean().default(false),
  tabs: z.array(z.enum(["description", "shipping", "reviews"])).default(["description", "shipping", "reviews"]),
});

const productCard = obj({
  style: z.enum(["minimal", "bordered", "overlay"]).default("minimal"),
  imageRatio: z.enum(["1:1", "4:5", "3:4"]).default("4:5"),
  showSecondImageOnHover: z.boolean().default(true),
  quickAdd: z.boolean().default(true),
});

// ───────────────────────── seo, locale, legal ─────────────────────────

const seo = obj({
  defaultDescription: text.max(200),
  siteUrl: z.url().refine((u) => /^https?:\/\//.test(u) && !u.endsWith("/"), "Use http(s) and no trailing slash"),
  ogImage: imagePath,
  ogImageAlt: text.max(120).optional(),
  titleTemplate: z.string().refine((t) => t.includes("%s"), 'Must contain "%s"').optional(),
  defaultTitle: text.max(70, "Keep titles under 70 characters").optional(),
  twitterHandle: z.string().regex(/^@\w{1,15}$/, "Use @handle").optional(),
  locale: z.string().regex(/^[a-z]{2}_[A-Z]{2}$/, "Use a code like en_US").optional(),
  noindex: z.boolean().optional(),
  verification: obj({ google: text.optional(), bing: text.optional() }).optional(),
});

const locale = obj({
  language: z.enum(["en"]),
  direction: z.enum(["ltr", "rtl"]).default("ltr"),
  timeFormat: z.enum(["12h", "24h"]).default("12h"),
});

const integrations = obj({
  googleAnalyticsId: emptyOr(/^G-[A-Z0-9]{6,}$/, "Use a GA4 id like G-XXXXXXXXXX").default(""),
  metaPixelId: emptyOr(/^\d{10,20}$/, "Meta Pixel ids are 10 to 20 digits").default(""),
  customDomain: emptyOr(/^(?!-)[a-z0-9-]+(\.[a-z0-9-]+)+$/i, "Use a bare domain like example.com").default(""),
});

const legalDoc = obj({ title: text, updated: isoDate, body: z.array(text).min(1) });

const legal = obj({
  privacy: legalDoc.optional(),
  terms: legalDoc.optional(),
  returns: legalDoc.optional(),
  shipping: legalDoc.optional(),
  cookies: obj({ message: text, acceptLabel: text, declineLabel: text }).optional(),
});

// ───────────────────────── root ─────────────────────────

export const configSchema = obj({
  id: kebab,
  version: z.number().int().positive().optional(),
  brand,
  theme,
  layout,
  pages,
  content: content.default({}),
  business,
  currency,
  pricing,
  inventory: inventory.prefault({}),
  catalog: catalog.prefault({}),
  checkout,
  shipping,
  invoices: invoices.prefault({}),
  features: features.prefault({}),
  productPage: productPage.prefault({}),
  productCard: productCard.prefault({}),
  seo,
  locale,
  integrations: integrations.prefault({}),
  legal: legal.default({}),
}).superRefine((cfg, ctx) => {
  const add = (path: (string | number)[], message: string) => ctx.addIssue({ code: "custom", path, message });
  const pageMap = cfg.pages as Record<string, z.infer<typeof page> | undefined>;

  if (!cfg.pages.home.enabled) add(["pages", "home", "enabled"], "The home page cannot be disabled");

  // Sections: unique ids, content present, features on.
  const seenIds = new Map<string, string>();
  for (const [pageKey, p] of Object.entries(pageMap)) {
    p?.sections.forEach((s, i) => {
      const at = ["pages", pageKey, "sections", i];
      const prev = seenIds.get(s.id);
      if (prev) add([...at, "id"], `Section id "${s.id}" is already used in pages.${prev}`);
      seenIds.set(s.id, pageKey);
      if (!s.enabled || !p.enabled) return;

      const key = SECTION_CONTENT[s.type];
      if (key && !cfg.content[key]) add([...at, "type"], `${s.type} needs content.${key}`);
      if (s.type === "newsletter" && !cfg.features.newsletter)
        add([...at, "type"], "A newsletter section needs features.newsletter = true");
      if (s.type === "reviews" && !cfg.features.reviews)
        add([...at, "type"], "A reviews section needs features.reviews = true");
      if (s.type === "hero") {
        if (s.variant === "video" && !s.props.video) add([...at, "props", "video"], 'The "video" hero needs props.video');
        if ((s.variant === "fullscreen" || s.variant === "split") && !s.props.image)
          add([...at, "props", "image"], `The "${s.variant}" hero needs props.image`);
      }
    });
  }

  // Internal links must point at an enabled page, a system route or a legal doc.
  const legalDocs = cfg.legal as Record<string, unknown>;
  const checkHref = (value: string, path: (string | number)[]) => {
    if (!value.startsWith("/")) return;
    const [first, second] = value.split(/[?#]/)[0].split("/").filter(Boolean);
    if (!first) return;
    if (first === "legal") {
      if (!second || !legalDocs[second]) add(path, `No legal document "${second ?? ""}" is defined`);
      return;
    }
    if ((SYSTEM_ROUTES as readonly string[]).includes(first)) return;
    if (!(PAGE_KEYS as readonly string[]).includes(first) || !pageMap[first]?.enabled)
      add(path, `"${value}" points to a page that is missing or disabled`);
  };
  cfg.layout.navbar.links.forEach((l, i) => checkHref(l.href, ["layout", "navbar", "links", i, "href"]));
  cfg.layout.footer.columns.forEach((c, ci) =>
    c.links.forEach((l, i) => checkHref(l.href, ["layout", "footer", "columns", ci, "links", i, "href"])),
  );
  if (cfg.layout.announcementBar.link)
    checkHref(cfg.layout.announcementBar.link.href, ["layout", "announcementBar", "link", "href"]);

  // Payments.
  const methods = cfg.checkout.payments.methods;
  if (methods.includes("transfer") && !cfg.checkout.payments.transfer)
    add(["checkout", "payments", "transfer"], '"transfer" is enabled: add checkout.payments.transfer.instructions');
  if (methods.includes("cod") && !cfg.checkout.cod)
    add(["checkout", "cod"], '"cod" is enabled: add checkout.cod (maxOrderTotal…)');
  if (cfg.checkout.cod && cfg.checkout.cod.maxOrderTotal <= 0)
    add(["checkout", "cod", "maxOrderTotal"], "maxOrderTotal must be greater than 0");
  const t = cfg.checkout.payments.transfer;
  if (t && t.reminderHours >= t.holdHours)
    add(["checkout", "payments", "transfer", "reminderHours"], "The reminder must come before the hold expires");

  // Shipping.
  if (!cfg.shipping.delivery && !cfg.shipping.pickup)
    add(["shipping"], "Add at least one shipping method: delivery or pickup");
  cfg.shipping.delivery?.zones.forEach((z, i) => {
    const freeOver = z.freeOver ?? cfg.shipping.delivery?.defaultFreeOver;
    if (freeOver !== undefined && z.minimumOrder !== undefined && freeOver < z.minimumOrder)
      add(["shipping", "delivery", "zones", i, "freeOver"], "freeOver is below minimumOrder, so delivery would always be free");
  });

  if (cfg.features.whatsappOrder && !cfg.business.whatsapp)
    add(["features", "whatsappOrder"], "whatsappOrder needs business.whatsapp");
  if (cfg.features.cookieBanner && !cfg.legal.cookies)
    add(["legal", "cookies"], "cookieBanner is on: add legal.cookies (message and button labels)");
});

export type SiteConfig = z.infer<typeof configSchema>;
export type SiteConfigInput = z.input<typeof configSchema>;
export type Page = z.infer<typeof page>;
export type Section = z.infer<typeof section>;
export type SectionOf<T extends SectionType> = Extract<Section, { type: T }>;
export type ColorSet = z.infer<typeof colorSet>;
export type Theme = z.infer<typeof theme>;
export type PaymentMethodId = (typeof PAYMENT_METHODS)[number];

/** Human-readable list of issues, used by the loader and scripts/check-config.ts. */
export function formatIssues(error: z.ZodError): string {
  return error.issues.map((i) => `  • ${i.path.join(".") || "(root)"}: ${i.message}`).join("\n");
}
