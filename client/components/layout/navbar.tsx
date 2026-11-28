import Image from "next/image";
import Link from "next/link";
import { Search, ShoppingBag, User } from "lucide-react";
import type { SiteConfig } from "@/config/schema";
import { cn } from "@/lib/utils";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { MobileMenu } from "./mobile-menu";

/**
 * Navbar variants (layout.navbar.variant):
 *  classic: logo start, links centre, icons end
 *  centered: links start, logo centre, icons end
 *  minimal: menu button + logo, icons end (links only in the menu)
 * Cart/account are stubs until M2/M4.
 */
export function Navbar({ config }: { config: SiteConfig }) {
  const { navbar } = config.layout;
  const links = navbar.links;
  const showToggle = config.theme.mode === "both";

  const logo = <Logo brand={config.brand} />;
  const linkList = (
    <ul className="flex items-center gap-7 text-[0.9375rem]">
      {links.map((l) => (
        <li key={l.href}>
          <Link href={l.href} className="relative py-2 transition-opacity hover:opacity-65">
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  );

  return (
    <header className={cn("z-40 border-b border-border bg-background/90 backdrop-blur-md", navbar.sticky && "sticky top-0")}>
      <div className="container-page grid h-16 grid-cols-[1fr_auto_1fr] items-center gap-4 md:h-[4.5rem]">
        {/* Start */}
        <div className="flex items-center gap-2">
          <MobileMenu links={links} brandName={config.brand.name} className={cn("-ms-2", navbar.variant !== "minimal" && "lg:hidden")} />
          {navbar.variant === "classic" && <div className="hidden lg:block">{logo}</div>}
          {navbar.variant === "minimal" && <div className="hidden sm:block">{logo}</div>}
          {navbar.variant === "centered" && <nav aria-label="Main" className="hidden lg:block">{linkList}</nav>}
        </div>

        {/* Centre */}
        <div className="flex justify-center">
          {navbar.variant === "classic" ? (
            <>
              <div className="lg:hidden">{logo}</div>
              <nav aria-label="Main" className="hidden lg:block">
                {linkList}
              </nav>
            </>
          ) : navbar.variant === "centered" ? (
            logo
          ) : (
            <div className="sm:hidden">{logo}</div>
          )}
        </div>

        {/* End */}
        <div className="-me-2 flex items-center justify-end gap-0.5">
          {showToggle && <ThemeToggle className="hidden md:grid" />}
          <IconLink href="/search" label="Search">
            <Search />
          </IconLink>
          <IconLink href="/account" label="Account" className="hidden sm:grid">
            <User />
          </IconLink>
          <IconLink href="/cart" label="Cart, 0 items">
            <ShoppingBag />
          </IconLink>
        </div>
      </div>
    </header>
  );
}

function Logo({ brand }: { brand: SiteConfig["brand"] }) {
  return (
    <Link href="/" className="flex items-center" aria-label={`${brand.name}, home`}>
      {brand.logo ? (
        <>
          <Image src={`/${brand.logo.light}`} alt="" width={140} height={36} loading="eager" fetchPriority="high" className={cn("h-8 w-auto", brand.logo.dark && "dark:hidden")} />
          {brand.logo.dark && <Image src={`/${brand.logo.dark}`} alt="" width={140} height={36} loading="eager" fetchPriority="high" className="hidden h-8 w-auto dark:block" />}
        </>
      ) : (
        <span className="font-heading text-xl leading-none tracking-[var(--mesa-heading-tracking)] whitespace-nowrap [text-transform:var(--mesa-heading-case)] md:text-2xl">
          {brand.wordmark ?? brand.name}
        </span>
      )}
    </Link>
  );
}

function IconLink({ href, label, className, children }: { href: string; label: string; className?: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={cn("grid size-10 place-items-center rounded-full transition-colors hover:bg-foreground/[0.06] [&_svg]:size-[19px] [&_svg]:stroke-[1.75]", className)}
    >
      {children}
    </Link>
  );
}
