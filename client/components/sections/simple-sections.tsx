import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import type { SectionOf, SiteConfig } from "@/config/schema";
import { ConfigIcon } from "@/components/ui/config-icon";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Field } from "@/components/ui/field";
import { cn } from "@/lib/utils";

/** Config-driven sections that need no API data (M1). */

export function SectionHeading({
  title,
  subtitle,
  cta,
  className,
}: {
  title?: string;
  subtitle?: string;
  cta?: { label: string; href: string };
  className?: string;
}) {
  if (!title) return null;
  return (
    <div className={cn("mb-8 flex items-end justify-between gap-6 md:mb-12", className)}>
      <div className="grid gap-2">
        <h2 className="text-headline">{title}</h2>
        {subtitle && <p className="text-muted-foreground md:text-lg">{subtitle}</p>}
      </div>
      {cta && (
        <Link href={cta.href} className="group hidden shrink-0 items-center gap-1.5 text-sm font-medium sm:inline-flex">
          {cta.label}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:-scale-x-100" />
        </Link>
      )}
    </div>
  );
}

export function UspStrip({ section }: { section: SectionOf<"uspStrip"> }) {
  const inline = section.variant === "inline";
  return (
    <section className="border-y border-border">
      <ul
        className={cn(
          "container-page grid py-8 md:py-10",
          inline ? "gap-4 sm:grid-cols-2 lg:grid-cols-4" : "grid-cols-2 gap-x-4 gap-y-8 lg:grid-cols-4",
        )}
      >
        {section.props.items.map((item) => (
          <li key={item.title} className={cn("flex gap-3", inline ? "items-center" : "flex-col md:flex-row md:items-start")}>
            <ConfigIcon name={item.icon} className="size-6 shrink-0 text-accent" strokeWidth={1.5} />
            <div className="grid gap-1">
              <p className="text-sm font-medium md:text-[0.9375rem]">{item.title}</p>
              {item.text && !inline && <p className="text-sm text-muted-foreground">{item.text}</p>}
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function Marquee({ section }: { section: SectionOf<"marquee"> }) {
  const items = section.props.items;
  const outline = section.variant === "outline";
  const row = (hidden: boolean) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-10 pe-10">
      {items.map((t, i) => (
        <li key={`${t}-${i}`} className="flex items-center gap-10">
          <span
            className={cn(
              "font-heading text-4xl tracking-[var(--mesa-heading-tracking)] whitespace-nowrap [text-transform:var(--mesa-heading-case)] md:text-6xl",
              outline && "text-transparent [-webkit-text-stroke:1px_var(--foreground)]",
            )}
          >
            {t}
          </span>
          <span aria-hidden className="size-2 rounded-full bg-accent" />
        </li>
      ))}
    </ul>
  );
  return (
    <section className={cn("overflow-hidden py-8 md:py-12", !outline && "bg-card")} aria-label={items.join(", ")}>
      <div className="flex w-max animate-marquee [--marquee-duration:40s] hover:[animation-play-state:paused]">
        {row(false)}
        {row(true)}
      </div>
    </section>
  );
}

export function About({ section, content }: { section: SectionOf<"about">; content: NonNullable<SiteConfig["content"]["about"]> }) {
  const stacked = section.variant === "stacked";
  return (
    <section className="container-page section-y">
      <div className={cn("grid items-center gap-10 lg:gap-20", !stacked && "md:grid-cols-2")}>
        <div className={cn("relative overflow-hidden rounded-xl bg-muted", stacked ? "aspect-[16/9]" : "aspect-[4/5]")}>
          <Image src={`/${content.image}`} alt={content.imageAlt ?? ""} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
        </div>
        <div className={cn("grid gap-6", stacked && "mx-auto max-w-2xl")}>
          {content.eyebrow && <p className="text-eyebrow text-muted-foreground">{content.eyebrow}</p>}
          <h2 className="text-headline">{content.title}</h2>
          <div className="grid gap-4 text-lg leading-relaxed text-muted-foreground">
            {content.body.map((para) => (
              <p key={para}>{para}</p>
            ))}
          </div>
          {content.cta && (
            <Link href={content.cta.href} className={cn(buttonVariants({ variant: "outline" }), "justify-self-start")}>
              {content.cta.label}
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

export function Faq({ section, faqs }: { section: SectionOf<"faq">; faqs: NonNullable<SiteConfig["content"]["faqs"]> }) {
  const columns = section.variant === "columns";
  return (
    <section className="container-page section-y">
      <div className={cn("grid items-start gap-8", !columns && "lg:grid-cols-[1fr_2fr] lg:gap-20")}>
        <SectionHeading title={section.props.title} className="mb-0 md:mb-0" />
        {columns ? (
          <dl className="grid gap-x-12 gap-y-10 md:grid-cols-2">
            {faqs.map((f) => (
              <div key={f.question} className="grid gap-2">
                <dt className="text-lg font-medium">{f.question}</dt>
                <dd className="leading-relaxed text-muted-foreground">{f.answer}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <div className="border-t border-border">
            {faqs.map((f) => (
              // Native <details>: accessible accordion with no JS.
              <details key={f.question} className="group border-b border-border">
                <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-lg font-medium [&::-webkit-details-marker]:hidden">
                  {f.question}
                  <Plus aria-hidden className="size-5 shrink-0 transition-transform duration-300 group-open:rotate-45" />
                </summary>
                <p className="max-w-prose pb-6 leading-relaxed text-muted-foreground">{f.answer}</p>
              </details>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function Stats({ section, stats }: { section: SectionOf<"stats">; stats: NonNullable<SiteConfig["content"]["stats"]> }) {
  const cards = section.variant === "cards";
  return (
    <section className="container-page section-y">
      <dl className={cn("grid gap-4", stats.length > 2 ? "sm:grid-cols-3" : "sm:grid-cols-2")}>
        {stats.map((s) => (
          <div key={s.label} className={cn("grid gap-2", cards ? "rounded-xl bg-card p-8 shadow-card" : "border-t border-border pt-6")}>
            <dt className="order-2 text-muted-foreground">{s.label}</dt>
            <dd className="order-1 font-heading text-5xl tracking-[var(--mesa-heading-tracking)] [text-transform:var(--mesa-heading-case)] md:text-6xl">{s.value}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function PageHeader({ section }: { section: SectionOf<"pageHeader"> }) {
  const p = section.props;
  if (section.variant === "image" && p.image)
    return (
      <section className="relative isolate flex min-h-[22rem] items-end overflow-hidden text-white">
        <Image src={`/${p.image}`} alt="" fill loading="eager" fetchPriority="high" sizes="100vw" className="-z-10 object-cover" />
        <div aria-hidden className="absolute inset-0 -z-10 bg-black/45" />
        <div className="container-page grid gap-3 py-12">
          <h1 className="text-headline">{p.title}</h1>
          {p.subtitle && <p className="text-lg text-white/85">{p.subtitle}</p>}
        </div>
      </section>
    );
  return (
    <section className="container-page grid gap-3 pt-12 pb-8 md:pt-20 md:pb-12">
      <h1 className="text-headline">{p.title}</h1>
      {p.subtitle && <p className="text-lg text-muted-foreground">{p.subtitle}</p>}
    </section>
  );
}

/** Newsletter UI. The form posts to the newsletter API in M8; in M1 it is disabled. */
export function Newsletter({ section }: { section: SectionOf<"newsletter"> }) {
  const p = section.props;
  const split = section.variant === "split";
  return (
    <section className="container-page section-y">
      <div
        className={cn(
          "grid gap-8 rounded-2xl bg-primary p-8 text-primary-foreground md:p-14",
          split ? "lg:grid-cols-2 lg:items-center lg:gap-16" : "justify-items-center text-center",
        )}
      >
        <div className="grid max-w-xl gap-3">
          <h2 className="text-headline">{p.title}</h2>
          {p.text && <p className="text-lg opacity-80">{p.text}</p>}
        </div>
        <form className="flex w-full max-w-md flex-col gap-3 sm:flex-row" aria-label="Newsletter sign-up">
          <Input
            type="email"
            required
            placeholder="Your email"
            aria-label="Email"
            autoComplete="email"
            className="border-primary-foreground/30 bg-transparent text-primary-foreground placeholder:text-primary-foreground/60 focus-visible:border-primary-foreground"
          />
          <Button type="submit" variant="secondary" size="lg" className="h-12 shrink-0" disabled title="Coming in M8">
            {p.buttonLabel}
          </Button>
        </form>
      </div>
    </section>
  );
}

/** Contact info + message form UI (messages API arrives with M8). */
export function Contact({ section, business }: { section: SectionOf<"contact">; business: SiteConfig["business"] }) {
  const tel = business.phone.replace(/[^\d+]/g, "");
  return (
    <section className="container-page section-y">
      <div className={cn("grid gap-12", section.variant === "split" && "lg:grid-cols-2 lg:gap-20")}>
        <div className="grid content-start gap-6">
          <SectionHeading title={section.props.title} className="mb-0 md:mb-0" />
          <address className="grid gap-4 text-lg not-italic">
            <p>
              {business.address.street}
              <br />
              {business.address.city}, {business.address.country}
            </p>
            <a href={`tel:${tel}`} className="hover:underline">
              {business.phone}
            </a>
            <a href={`mailto:${business.email}`} className="hover:underline">
              {business.email}
            </a>
            {business.whatsapp && (
              <a href={`https://wa.me/${business.whatsapp.number.replace("+", "")}`} className="hover:underline" target="_blank" rel="noopener noreferrer">
                WhatsApp
              </a>
            )}
          </address>
        </div>
        <form className="grid content-start gap-5" aria-label="Contact form">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Name">
              <Input autoComplete="name" />
            </Field>
            <Field label="Email">
              <Input type="email" autoComplete="email" />
            </Field>
          </div>
          <Field label="Message">
            <Textarea rows={5} />
          </Field>
          <Button type="submit" size="lg" className="justify-self-start" disabled title="Coming in M8">
            Send message
          </Button>
        </form>
      </div>
    </section>
  );
}
