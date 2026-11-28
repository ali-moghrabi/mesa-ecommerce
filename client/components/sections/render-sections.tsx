import type { Section, SiteConfig } from "@/config/schema";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { Hero } from "./hero";
import { About, Contact, Faq, Marquee, Newsletter, PageHeader, SectionHeading, Stats, UspStrip } from "./simple-sections";

/**
 * Renders a page's sections from the config, in order.
 * Data-backed sections (catalog, banners, reviews, gallery) render a shape-matched skeleton
 * until the milestone that brings their API (see PLAN.md), so pages already lay out correctly.
 */
export function RenderSections({ sections, config }: { sections: Section[]; config: SiteConfig }) {
  return (
    <>
      {sections
        .filter((s) => s.enabled)
        .map((s) => (
          <SectionSwitch key={s.id} section={s} config={config} />
        ))}
    </>
  );
}

const RATIO = { "1:1": "aspect-square", "4:5": "aspect-[4/5]", "3:4": "aspect-[3/4]" } as const;

function SectionSwitch({ section: s, config }: { section: Section; config: SiteConfig }) {
  const { content } = config;
  switch (s.type) {
    case "hero":
      return <Hero section={s} />;
    case "uspStrip":
      return <UspStrip section={s} />;
    case "marquee":
      return <Marquee section={s} />;
    case "about":
      return content.about ? <About section={s} content={content.about} /> : null;
    case "faq":
      return content.faqs ? <Faq section={s} faqs={content.faqs} /> : null;
    case "stats":
      return content.stats ? <Stats section={s} stats={content.stats} /> : null;
    case "pageHeader":
      return <PageHeader section={s} />;
    case "newsletter":
      return <Newsletter section={s} />;
    case "contact":
      return <Contact section={s} business={config.business} />;

    // ── Data-backed: placeholders until their milestone ──
    case "productRail":
      return (
        <Placeholder milestone="M3" title={s.props.title} subtitle={s.props.subtitle} cta={s.props.cta}>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:gap-x-5 lg:grid-cols-4">
            {Array.from({ length: Math.min(s.props.limit, 4) }, (_, i) => (
              <div key={i} className="grid gap-3">
                <Skeleton className={cn("rounded-lg", RATIO[config.productCard.imageRatio])} />
                <Skeleton className="h-4 w-3/4" />
                <Skeleton className="h-4 w-1/3" />
              </div>
            ))}
          </div>
        </Placeholder>
      );
    case "collectionTiles":
      return (
        <Placeholder milestone="M3" title={s.props.title}>
          <div className={cn("grid gap-3 md:gap-5", s.variant === "mosaic" ? "md:grid-cols-2 md:grid-rows-2" : "md:grid-cols-3")}>
            {s.props.collectionSlugs.slice(0, 3).map((slug, i) => (
              <Skeleton
                key={slug}
                className={cn("rounded-xl", s.variant === "mosaic" ? (i === 0 ? "aspect-[4/5] md:row-span-2 md:aspect-auto" : "aspect-[16/9]") : "aspect-[4/3]")}
              />
            ))}
          </div>
        </Placeholder>
      );
    case "brandStrip":
      return (
        <Placeholder milestone="M3" title={s.props.title}>
          <div className="flex gap-6 overflow-hidden">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-12 w-32 shrink-0" />
            ))}
          </div>
        </Placeholder>
      );
    case "promoBanner":
      return (
        <Placeholder milestone="M8">
          <Skeleton className="aspect-[16/7] rounded-2xl" />
        </Placeholder>
      );
    case "reviews":
      return (
        <Placeholder milestone="M8" title={s.props.title}>
          <div className="grid gap-4 md:grid-cols-3">
            {Array.from({ length: 3 }, (_, i) => (
              <Skeleton key={i} className="h-44 rounded-xl" />
            ))}
          </div>
        </Placeholder>
      );
    case "gallery":
    case "photoReel":
      return (
        <Placeholder milestone="M8" title={s.props.title}>
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="aspect-square rounded-lg" />
            ))}
          </div>
        </Placeholder>
      );
  }
}

function Placeholder({
  milestone,
  title,
  subtitle,
  cta,
  children,
}: {
  milestone: string;
  title?: string;
  subtitle?: string;
  cta?: { label: string; href: string };
  children: React.ReactNode;
}) {
  return (
    <section className="container-page section-y" data-placeholder={milestone}>
      <SectionHeading title={title} subtitle={subtitle} cta={cta} />
      {children}
    </section>
  );
}
