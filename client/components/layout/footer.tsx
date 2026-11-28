import Link from "next/link";
import { cacheLife } from "next/cache";
import type { SiteConfig } from "@/config/schema";
import { cn } from "@/lib/utils";

const SOCIAL_LABEL: Record<string, string> = {
  instagram: "Instagram",
  facebook: "Facebook",
  tiktok: "TikTok",
  x: "X",
  youtube: "YouTube",
  linkedin: "LinkedIn",
  pinterest: "Pinterest",
};

/** Cached so prerendering does not read the clock (Cache Components rule). */
async function currentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

/** Footer variants: columns (blurb + link columns), minimal (one row), centered. */
export async function Footer({ config }: { config: SiteConfig }) {
  const { footer } = config.layout;
  const { brand, business } = config;
  const year = await currentYear();
  const copyright = `© ${year} ${footer.copyright ?? business.legal.companyName}`;

  const socials = business.socials.length > 0 && (
    <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm">
      {business.socials.map((s) => (
        <li key={s.url}>
          <a href={s.url} target="_blank" rel="noopener noreferrer" className="hover:underline">
            {SOCIAL_LABEL[s.platform]}
          </a>
        </li>
      ))}
    </ul>
  );

  if (footer.variant !== "columns")
    return (
      <footer className="mt-auto border-t border-border">
        <div
          className={cn(
            "container-page flex flex-col gap-4 py-10 text-sm text-muted-foreground",
            footer.variant === "minimal" ? "md:flex-row md:items-center md:justify-between" : "items-center text-center",
          )}
        >
          <span className="font-heading text-lg text-foreground">{brand.wordmark ?? brand.name}</span>
          {socials}
          <p>{copyright}</p>
        </div>
      </footer>
    );

  return (
    <footer className="mt-auto border-t border-border bg-card">
      <div className="container-page grid gap-12 py-14 md:py-20 lg:grid-cols-[1.2fr_2fr]">
        <div className="grid content-start gap-4">
          <span className="font-heading text-2xl">{brand.wordmark ?? brand.name}</span>
          {footer.blurb && <p className="max-w-sm text-muted-foreground">{footer.blurb}</p>}
          <address className="text-sm text-muted-foreground not-italic">
            {business.address.street}, {business.address.city}
            <br />
            <a href={`tel:${business.phone.replace(/[^\d+]/g, "")}`} className="hover:text-foreground">
              {business.phone}
            </a>
            {" · "}
            <a href={`mailto:${business.email}`} className="hover:text-foreground">
              {business.email}
            </a>
          </address>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3">
          {footer.columns.map((col) => (
            <div key={col.title}>
              <p className="mb-4 text-eyebrow text-muted-foreground">{col.title}</p>
              <ul className="grid gap-3 text-[0.9375rem]">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="hover:underline">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
      <div className="border-t border-border">
        <div className="container-page flex flex-col gap-3 py-6 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
          <p>{copyright}</p>
          {socials}
        </div>
      </div>
    </footer>
  );
}
