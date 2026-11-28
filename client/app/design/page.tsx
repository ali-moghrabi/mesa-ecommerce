import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArrowRight, Heart, ShoppingBag } from "lucide-react";
import { getConfig } from "@/config/loader";
import { FONT_PAIRS } from "@/config/font-pairs";
import { currencyDisplay } from "@/lib/site";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field } from "@/components/ui/field";
import { Checkbox, Input, Select, Textarea } from "@/components/ui/input";
import { Price } from "@/components/ui/price";
import { Rating } from "@/components/ui/rating";
import { Skeleton } from "@/components/ui/skeleton";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { ProductCard, type ProductCardData } from "@/components/shop/product-card";
import { OptionDemos, StepperDemos } from "./demos";

/**
 * Living style guide: every token and primitive, rendered with the current shop's config.
 * Used for screenshot review at 390px / 1440px, light and dark. Never indexed;
 * hidden in production unless MESA_DESIGN_PAGE=on.
 */
export const metadata: Metadata = { title: "Design system", robots: { index: false, follow: false } };

const img = (name: string, alt: string) => ({ src: `/design/${name}.svg`, alt });

const PRODUCTS: ProductCardData[] = [
  {
    href: "#",
    title: "Kiln vase, tall",
    kicker: "Atelier Jounieh",
    image: img("vase-terracotta", "Tall terracotta stoneware vase"),
    hoverImage: img("vase-terracotta-2", ""),
    price: 6800,
    compareAt: 8500,
    rating: { value: 4.8, count: 126 },
    swatches: [
      { label: "Terracotta", hex: "#B8613A" },
      { label: "Sage", hex: "#7E8F79" },
      { label: "Cream", hex: "#EDE3CF" },
    ],
  },
  {
    href: "#",
    title: "Everyday mug",
    kicker: "Atelier Jounieh",
    image: img("mug-sage", "Sage green stoneware mug"),
    hoverImage: img("mug-sage-2", ""),
    price: 2200,
    isNew: true,
    rating: { value: 4.6, count: 58 },
    swatches: [
      { label: "Sage", hex: "#7E8F79" },
      { label: "Terracotta", hex: "#B8613A" },
      { label: "Cream", hex: "#EDE3CF" },
      { label: "Charcoal", hex: "#2B2B2B" },
      { label: "Sky", hex: "#9CB7CF" },
      { label: "Rose", hex: "#D9A5A0" },
    ],
  },
  {
    href: "#",
    title: "Linen tea towel, set of two",
    kicker: "Zgharta Weavers",
    image: img("towel-indigo", "Indigo linen tea towels"),
    hoverImage: img("towel-indigo-2", ""),
    price: 3400,
    lowStock: 2,
  },
  {
    href: "#",
    title: "Serving bowl",
    kicker: "Atelier Jounieh",
    image: img("bowl-cream", "Cream glazed serving bowl"),
    hoverImage: img("bowl-cream-2", ""),
    price: 4500,
    priceVaries: true,
    soldOut: true,
  },
];

const MORE: ProductCardData[] = [
  {
    href: "#",
    title: "Brass table lamp",
    kicker: "Baskinta Studio",
    image: img("lamp-brass", "Brass table lamp, lit"),
    hoverImage: img("lamp-brass-2", ""),
    price: 18500,
    leadTimeDays: 14,
    rating: { value: 5, count: 9 },
  },
  {
    href: "#",
    title: "Runner 041 “Volt”",
    kicker: "Volt",
    image: img("sneaker-volt", "Black runner sneaker with neon sole"),
    hoverImage: img("sneaker-volt-2", ""),
    price: 12900,
    compareAt: 15900,
    isNew: true,
  },
];

function Section({ id, title, intro, children }: { id: string; title: string; intro?: string; children: React.ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-border py-14 md:py-20">
      <div className="mb-8 grid gap-2 md:mb-12 md:grid-cols-[minmax(0,18rem)_1fr] md:gap-12">
        <h2 className="text-title">{title}</h2>
        {intro && <p className="max-w-prose text-muted-foreground md:pt-1.5">{intro}</p>}
      </div>
      {children}
    </section>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return <p className="mb-3 text-eyebrow text-muted-foreground">{children}</p>;
}

const TOKENS = [
  ["background", "Page"],
  ["foreground", "Text"],
  ["muted-foreground", "Muted text"],
  ["primary", "Primary"],
  ["accent", "Accent"],
  ["card", "Surface"],
  ["secondary", "Secondary"],
  ["border", "Border"],
  ["destructive", "Error"],
  ["success", "Success"],
] as const;

const NAV = [
  ["colors", "Colour"],
  ["type", "Type"],
  ["shape", "Shape"],
  ["buttons", "Buttons"],
  ["forms", "Forms"],
  ["badges", "Badges & price"],
  ["cards", "Product card"],
  ["loading", "Loading"],
] as const;

export default async function DesignPage() {
  if (process.env.NODE_ENV === "production" && process.env.MESA_DESIGN_PAGE !== "on") notFound();

  const cfg = getConfig();
  const { currency, secondary } = await currencyDisplay();
  const pair = FONT_PAIRS[cfg.theme.fonts.pair];
  const card = cfg.productCard;

  return (
    <main className="container-page pb-24">
      {/* Header */}
      <header className="flex flex-col gap-8 pt-10 pb-12 md:pt-16 md:pb-16">
        <div className="flex items-center justify-between gap-4">
          <p className="text-eyebrow text-muted-foreground">MESA · Design system</p>
          {cfg.theme.mode === "both" && <ThemeToggle />}
        </div>
        <div className="grid gap-6 md:grid-cols-[1fr_auto] md:items-end">
          <h1 className="text-display max-w-[14ch]">{cfg.brand.name}</h1>
          <dl className="grid grid-cols-2 gap-x-8 gap-y-3 text-sm md:text-end">
            {[
              ["Site", cfg.id],
              ["Fonts", cfg.theme.fonts.pair],
              ["Radius", cfg.theme.radius],
              ["Buttons", `${cfg.theme.buttonShape} · ${cfg.theme.buttonStyle}`],
              ["Mode", cfg.theme.mode],
              ["Density", cfg.theme.density],
            ].map(([k, v]) => (
              <div key={k}>
                <dt className="text-muted-foreground">{k}</dt>
                <dd className="font-medium">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <nav aria-label="Sections" className="-mx-4 overflow-x-auto px-4 scrollbar-none md:mx-0 md:px-0">
          <ul className="flex gap-2">
            {NAV.map(([id, label]) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="inline-flex h-9 items-center rounded-button border border-border px-3.5 text-sm whitespace-nowrap transition-colors hover:border-foreground"
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </header>

      <Section id="colors" title="Colour" intro="From theme.colors in the site config. Foreground colours on primary and accent are picked automatically for contrast.">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {TOKENS.map(([token, label]) => (
            <li key={token} className="overflow-hidden rounded-lg border border-border">
              <div className="h-20 md:h-24" style={{ background: `var(--${token})` }} />
              <div className="px-3 py-2.5">
                <p className="text-sm font-medium">{label}</p>
                <p className="font-mono text-xs text-muted-foreground">--{token}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className="mt-6 grid gap-3 sm:grid-cols-2">
          <div className="flex h-16 items-center justify-between rounded-lg bg-primary px-5 text-primary-foreground">
            <span className="font-medium">Text on primary</span>
            <ShoppingBag className="size-5" />
          </div>
          <div className="flex h-16 items-center justify-between rounded-lg bg-accent px-5 text-accent-foreground">
            <span className="font-medium">Text on accent</span>
            <Heart className="size-5" />
          </div>
        </div>
      </Section>

      <Section id="type" title="Type" intro={`${pair.heading} for headings, ${pair.body} for text. ${pair.mood}. Loaded with next/font, display swap.`}>
        <div className="grid gap-10">
          <div>
            <Label>Display</Label>
            <p className="text-display">Made slowly, by hand.</p>
          </div>
          <div className="grid gap-10 md:grid-cols-2">
            <div>
              <Label>Headline</Label>
              <h2 className="text-headline">New in this week</h2>
            </div>
            <div>
              <Label>Title</Label>
              <h3 className="text-title">Stoneware from Jounieh</h3>
            </div>
          </div>
          <div className="grid gap-10 md:grid-cols-2">
            <div>
              <Label>Body</Label>
              <p className="max-w-prose text-base leading-relaxed md:text-lg">
                Each piece is thrown on the wheel, dried for a week and fired twice. Small variations in glaze are part of
                the charm. No two bowls are quite the same.
              </p>
            </div>
            <div className="grid content-start gap-4">
              <div>
                <Label>Eyebrow</Label>
                <p className="text-eyebrow">Autumn collection</p>
              </div>
              <div>
                <Label>Small / muted</Label>
                <p className="text-sm text-muted-foreground">Free delivery in Beirut on orders over $75.</p>
              </div>
            </div>
          </div>
        </div>
      </Section>

      <Section id="shape" title="Shape & depth" intro="theme.radius, theme.buttonShape and theme.shadow.">
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {[
            ["rounded-sm", "Small"],
            ["rounded-lg", "Base"],
            ["rounded-2xl", "Large"],
            ["rounded-button", "Button"],
          ].map(([cls, label]) => (
            <div key={cls} className="grid gap-2">
              <div className={`h-24 border border-border bg-card shadow-card ${cls}`} />
              <p className="text-sm">
                {label} <span className="font-mono text-xs text-muted-foreground">{cls}</span>
              </p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="buttons" title="Buttons" intro="Press feedback is a transform only (scale), so it stays at 60fps. Loading keeps the button's width.">
        <div className="grid gap-8">
          <div>
            <Label>Variants</Label>
            <div className="flex flex-wrap items-center gap-3">
              <Button>Add to cart</Button>
              <Button variant="accent">Shop the sale</Button>
              <Button variant="secondary">Secondary</Button>
              <Button variant="outline">Outline</Button>
              <Button variant="ghost">Ghost</Button>
              <Button variant="link">Link button</Button>
              <Button variant="destructive">Remove</Button>
            </div>
          </div>
          <div>
            <Label>Sizes</Label>
            <div className="flex flex-wrap items-center gap-3">
              <Button size="sm">Small</Button>
              <Button size="md">Medium</Button>
              <Button size="lg">
                Large <ArrowRight />
              </Button>
              <Button size="icon-sm" variant="outline" aria-label="Wishlist">
                <Heart />
              </Button>
              <Button size="icon" variant="outline" aria-label="Wishlist">
                <Heart />
              </Button>
              <Button size="icon-lg" aria-label="Cart">
                <ShoppingBag />
              </Button>
            </div>
          </div>
          <div>
            <Label>States</Label>
            <div className="flex flex-wrap items-center gap-3">
              <Button loading>Placing order</Button>
              <Button disabled>Sold out</Button>
              <Button variant="outline" disabled>
                Disabled
              </Button>
            </div>
          </div>
          <div className="max-w-md">
            <Label>Full width (mobile CTA)</Label>
            <Button size="lg" block>
              <ShoppingBag /> Add to cart · $68
            </Button>
          </div>
        </div>
      </Section>

      <Section id="forms" title="Forms" intro="Native controls, 16px text on phones (no iOS zoom), labels and errors wired with aria.">
        <div className="grid gap-x-10 gap-y-8 md:grid-cols-2">
          <div className="grid content-start gap-6">
            <Field label="Full name">
              <Input placeholder="Rania Haddad" autoComplete="name" />
            </Field>
            <Field label="Phone" hint="We call to confirm cash-on-delivery orders.">
              <Input type="tel" placeholder="+961 71 123 456" inputMode="tel" autoComplete="tel" />
            </Field>
            <Field label="Email" error="Enter a valid email address, like name@example.com">
              <Input type="email" defaultValue="rania@" />
            </Field>
            <Field label="Delivery zone">
              <Select defaultValue="beirut">
                {(cfg.shipping.delivery?.zones ?? []).map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Order note" optional>
              <Textarea placeholder="Leave it with the concierge" />
            </Field>
            <label className="flex items-center gap-3 text-sm">
              <Checkbox defaultChecked /> Email me about new pieces
            </label>
            <label className="flex items-center gap-3 text-sm">
              <Checkbox /> Create an account for faster checkout
            </label>
          </div>
          <div className="grid content-start gap-10">
            <OptionDemos />
            <div>
              <Label>Quantity</Label>
              <StepperDemos />
            </div>
            <div className="flex gap-2">
              <Input placeholder="Discount code" className="uppercase placeholder:normal-case" aria-label="Discount code" />
              <Button variant="outline" className="h-12">
                Apply
              </Button>
            </div>
          </div>
        </div>
      </Section>

      <Section id="badges" title="Badges & price" intro="Amounts are integers in minor units from the API; the client only formats them. The LBP line uses the shop's rate.">
        <div className="grid gap-10">
          <div className="flex flex-wrap gap-2">
            <Badge variant="sale">−20%</Badge>
            <Badge variant="new">New</Badge>
            <Badge variant="soldOut">Sold out</Badge>
            <Badge variant="lowStock">Only 2 left</Badge>
            <Badge variant="outline">Made to order</Badge>
            <Badge>Backorder</Badge>
            <Badge variant="success">Delivered</Badge>
            <Badge variant="danger">Refused</Badge>
          </div>
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <Label>Regular</Label>
              <Price amount={4500} currency={currency} secondary={secondary} />
            </div>
            <div>
              <Label>Sale</Label>
              <Price amount={6800} compareAt={8500} currency={currency} secondary={secondary} showPercent />
            </div>
            <div>
              <Label>From (variants)</Label>
              <Price amount={2200} from currency={currency} />
            </div>
            <div>
              <Label>Product page</Label>
              <Price amount={12950} compareAt={15900} currency={currency} secondary={secondary} size="lg" showPercent />
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-8">
            <Rating value={4.6} count={58} />
            <Rating value={3.5} size="md" />
          </div>
        </div>
      </Section>

      <Section
        id="cards"
        title="Product card"
        intro={`Configured style: ${card.style}, ${card.imageRatio}. Hover swaps to the second image (pointer devices only); phones get an always-visible quick-add.`}
      >
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:gap-x-5 lg:grid-cols-4">
          {PRODUCTS.map((p) => (
            <ProductCard key={p.title} product={p} config={card} currency={currency} secondary={secondary} />
          ))}
        </div>

        <div className="mt-16 grid gap-12">
          {(["minimal", "bordered", "overlay"] as const)
            .filter((style) => style !== card.style)
            .map((style) => (
              <div key={style}>
                <Label>Style: {style}</Label>
                <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:gap-x-5 lg:grid-cols-4">
                  {[...MORE, ...PRODUCTS.slice(0, 2)].map((p) => (
                    <ProductCard key={p.title} product={p} config={{ ...card, style }} currency={currency} secondary={secondary} />
                  ))}
                </div>
              </div>
            ))}
        </div>
      </Section>

      <Section id="loading" title="Loading" intro="Skeletons match the card's shape so nothing shifts when data arrives (CLS).">
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:gap-x-5 lg:grid-cols-4">
          {Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="grid gap-3">
              <Skeleton className={`rounded-lg ${{ "1:1": "aspect-square", "4:5": "aspect-[4/5]", "3:4": "aspect-[3/4]" }[card.imageRatio]}`} />
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/3" />
            </div>
          ))}
        </div>
      </Section>
    </main>
  );
}
