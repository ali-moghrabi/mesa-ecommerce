import Image from "next/image";
import Link from "next/link";
import type { SectionOf } from "@/config/schema";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/**
 * Hero variants: split (text + image side by side), fullscreen (image behind text),
 * video (looping muted video behind text), slider (DB banners in M8; renders like fullscreen until then).
 * The image is the LCP element: eager + fetchPriority high (Next 16 deprecated `priority`), and no entrance animation on it (storefront-design rule).
 */
export function Hero({ section }: { section: SectionOf<"hero"> }) {
  const p = section.props;
  const centered = p.align === "center";

  // Over a photo (inverted) buttons are white/outlined-white whatever the theme colours are.
  const ctas = (inverted: boolean) =>
    (p.cta || p.secondaryCta) && (
      <div className={cn("flex flex-wrap gap-3", centered && "justify-center")}>
        {p.cta && (
          <Link
            href={p.cta.href}
            className={cn(buttonVariants({ size: "lg" }), inverted && "bg-white text-neutral-950 hover:bg-white/90")}
          >
            {p.cta.label}
          </Link>
        )}
        {p.secondaryCta && (
          <Link
            href={p.secondaryCta.href}
            className={cn(
              buttonVariants({ size: "lg", variant: "outline" }),
              inverted && "border-white/50 text-white hover:border-white hover:bg-white/10",
            )}
          >
            {p.secondaryCta.label}
          </Link>
        )}
      </div>
    );

  const copy = (inverted: boolean) => (
    <div className={cn("grid max-w-2xl gap-6", centered && "mx-auto justify-items-center text-center")}>
      {p.eyebrow && <p className={cn("text-eyebrow", inverted ? "text-white/80" : "text-muted-foreground")}>{p.eyebrow}</p>}
      <h1 className="text-display">{p.title}</h1>
      {p.subtitle && <p className={cn("max-w-xl text-lg leading-relaxed", inverted ? "text-white/85" : "text-muted-foreground")}>{p.subtitle}</p>}
      {ctas(inverted)}
    </div>
  );

  if (section.variant === "split")
    return (
      <section className="container-page grid items-center gap-10 pt-6 pb-14 md:grid-cols-2 md:gap-12 md:py-16 lg:gap-20">
        <div className="order-2 md:order-1">{copy(false)}</div>
        <div className="relative order-1 aspect-[4/5] overflow-hidden rounded-xl bg-muted md:order-2 md:aspect-[5/6]">
          {p.image && (
            <Image src={`/${p.image}`} alt={p.imageAlt ?? ""} fill loading="eager" fetchPriority="high" sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
          )}
        </div>
      </section>
    );

  // fullscreen / video / slider
  return (
    <section className="relative isolate flex min-h-[min(88svh,56rem)] items-end overflow-hidden bg-neutral-900 text-white md:items-center">
      {section.variant === "video" && p.video ? (
        <video
          className="absolute inset-0 -z-10 size-full object-cover"
          src={`/${p.video}`}
          poster={p.image ? `/${p.image}` : undefined}
          autoPlay
          muted
          loop
          playsInline
          aria-hidden
        />
      ) : (
        p.image && <Image src={`/${p.image}`} alt={p.imageAlt ?? ""} fill loading="eager" fetchPriority="high" sizes="100vw" className="-z-10 object-cover" />
      )}
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-t from-black/70 via-black/25 to-black/10" />
      <div className="container-page py-16 md:py-24">{copy(true)}</div>
    </section>
  );
}
