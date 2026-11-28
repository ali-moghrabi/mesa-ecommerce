import Image from "next/image";
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Price, type SecondaryCurrency } from "@/components/ui/price";
import { Rating } from "@/components/ui/rating";
import { percentOff } from "@/lib/money";
import { cn } from "@/lib/utils";
import type { SiteConfig } from "@/config/schema";
import { QuickAddButton } from "./quick-add-button";
import { WishlistButton } from "./wishlist-button";

/** What a card needs. M3's catalog API returns this shape (prices in minor units, effective after sales). */
export type ProductCardData = {
  href: string;
  title: string;
  /** Brand or category line above the title. */
  kicker?: string;
  image: { src: string; alt: string };
  hoverImage?: { src: string; alt: string };
  price: number;
  compareAt?: number | null;
  /** Variants have different prices → "From $X". */
  priceVaries?: boolean;
  rating?: { value: number; count: number };
  isNew?: boolean;
  soldOut?: boolean;
  /** Stock left when low (shown below catalog/inventory.showLowStockBelow). */
  lowStock?: number;
  /** Made-to-order lead time in days. */
  leadTimeDays?: number;
  swatches?: { label: string; hex: string }[];
};

type CardConfig = SiteConfig["productCard"];

/** In dark mode, primary/foreground turn light; badges over (light) product photos must stay dark chips. */
const ON_IMAGE_DARK = "dark:bg-background/90 dark:text-foreground dark:backdrop-blur-sm";

const RATIO: Record<CardConfig["imageRatio"], string> = {
  "1:1": "aspect-square",
  "4:5": "aspect-[4/5]",
  "3:4": "aspect-[3/4]",
};

function ProductCard({
  product: p,
  config,
  currency,
  secondary,
  wishlist = true,
  priority = false,
  sizes = "(min-width: 1280px) 22vw, (min-width: 768px) 30vw, 48vw",
}: {
  product: ProductCardData;
  config: CardConfig;
  currency: string;
  secondary?: SecondaryCurrency | null;
  wishlist?: boolean;
  /** Only for the LCP card (first row of a page that opens on products): eager + high fetch priority. */
  priority?: boolean;
  sizes?: string;
}) {
  const off = percentOff(p.price, p.compareAt);
  const overlay = config.style === "overlay";
  const hover = config.showSecondImageOnHover && p.hoverImage;

  return (
    <article
      className={cn(
        "group/card relative flex flex-col",
        config.style === "bordered" && "overflow-hidden rounded-lg border border-border bg-card shadow-card",
      )}
    >
      <div className={cn("relative overflow-hidden bg-muted", RATIO[config.imageRatio], config.style !== "bordered" && "rounded-lg")}>
        <Image
          src={p.image.src}
          alt={p.image.alt}
          fill
          sizes={sizes}
          loading={priority ? "eager" : "lazy"}
          fetchPriority={priority ? "high" : "auto"}
          className={cn(
            "object-cover transition-[opacity,transform] duration-500 ease-out-soft",
            "[@media(hover:hover)]:group-hover/card:scale-[1.03]",
            hover && "[@media(hover:hover)]:group-hover/card:opacity-0",
            p.soldOut && "opacity-70",
          )}
        />
        {hover && (
          <Image
            src={p.hoverImage!.src}
            alt=""
            fill
            sizes={sizes}
            className="object-cover opacity-0 transition-[opacity,transform] duration-500 ease-out-soft [@media(hover:hover)]:group-hover/card:scale-[1.03] [@media(hover:hover)]:group-hover/card:opacity-100"
          />
        )}

        <div className="pointer-events-none absolute start-3 top-3 z-10 flex flex-col items-start gap-1.5">
          {p.soldOut ? (
            <Badge variant="soldOut" className={ON_IMAGE_DARK}>Sold out</Badge>
          ) : (
            <>
              {off > 0 && <Badge variant="sale">−{off}%</Badge>}
              {p.isNew && <Badge variant="new" className={ON_IMAGE_DARK}>New</Badge>}
              {p.lowStock !== undefined && <Badge variant="lowStock">Only {p.lowStock} left</Badge>}
              {p.leadTimeDays !== undefined && <Badge variant="outline">Made to order</Badge>}
            </>
          )}
        </div>

        {wishlist && (
          <WishlistButton productTitle={p.title} className="absolute end-2.5 top-2.5 z-20" />
        )}

        {config.quickAdd && !p.soldOut && (
          <>
            {/* Phones: always-visible round button. Hover devices: pill slides up on hover/focus. */}
            <QuickAddButton
              productTitle={p.title}
              variant="icon"
              className={cn("absolute end-2.5 z-20 [@media(hover:hover)]:hidden", overlay ? "top-14" : "bottom-2.5")}
            />
            <div
              className={cn(
                "absolute inset-x-3 z-20 hidden translate-y-3 opacity-0 transition-[opacity,transform] duration-300 ease-out-soft [@media(hover:hover)]:block",
                "group-hover/card:translate-y-0 group-hover/card:opacity-100 group-focus-within/card:translate-y-0 group-focus-within/card:opacity-100",
                overlay ? "top-14 flex justify-end" : "bottom-3",
              )}
            >
              <QuickAddButton productTitle={p.title} className={overlay ? "" : "w-full"} />
            </div>
          </>
        )}

        {overlay && (
          <div className="absolute inset-x-0 bottom-0 z-10 bg-linear-to-t from-black/75 via-black/35 to-transparent p-4 pt-16 text-white">
            <CardText p={p} currency={currency} secondary={secondary} inverted />
          </div>
        )}
      </div>

      {!overlay && (
        <div className={cn("pt-3.5", config.style === "bordered" && "p-4")}>
          <CardText p={p} currency={currency} secondary={secondary} />
        </div>
      )}
    </article>
  );
}

function CardText({
  p,
  currency,
  secondary,
  inverted = false,
}: {
  p: ProductCardData;
  currency: string;
  secondary?: SecondaryCurrency | null;
  inverted?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      {p.kicker && (
        <p className={cn("text-xs tracking-wide uppercase", inverted ? "text-white/75" : "text-muted-foreground")}>{p.kicker}</p>
      )}
      <h3 className="font-sans text-[0.9375rem] leading-snug font-medium tracking-normal normal-case">
        {/* Stretched link: the whole card is clickable; buttons sit above it (z-20). */}
        <Link href={p.href} className="outline-none after:absolute after:inset-0 after:z-10 focus-visible:underline">
          {p.title}
        </Link>
      </h3>
      <Price
        amount={p.price}
        compareAt={p.compareAt}
        from={p.priceVaries}
        currency={currency}
        secondary={secondary}
        size="sm"
        className={cn(inverted && "[&_*]:text-white! [&_s]:text-white/65!")}
      />
      {(p.swatches?.length || p.rating) && (
        <div className="mt-0.5 flex flex-wrap items-center justify-between gap-x-2 gap-y-1.5">
          {p.swatches?.length ? (
            <ul className="flex items-center gap-1.5" aria-label={`${p.swatches.length} colours`}>
              {p.swatches.slice(0, 4).map((s) => (
                <li
                  key={s.label}
                  title={s.label}
                  className="size-3.5 rounded-full border border-foreground/15"
                  style={{ backgroundColor: s.hex }}
                />
              ))}
              {p.swatches.length > 4 && <li className="text-xs text-muted-foreground">+{p.swatches.length - 4}</li>}
            </ul>
          ) : (
            <span />
          )}
          {p.rating && <Rating value={p.rating.value} count={p.rating.count} className={cn(inverted && "[&_*]:text-white!")} />}
        </div>
      )}
    </div>
  );
}

export { ProductCard };
