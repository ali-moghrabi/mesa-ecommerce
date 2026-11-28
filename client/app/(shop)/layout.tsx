import { getConfig } from "@/config/loader";
import { AnnouncementBar } from "@/components/layout/announcement-bar";
import { Navbar } from "@/components/layout/navbar";
import { Footer } from "@/components/layout/footer";
import { CookieBanner } from "@/components/layout/cookie-banner";

/** Storefront shell: announcement bar, navbar, page, footer, consent. */
export default function ShopLayout({ children }: LayoutProps<"/">) {
  const config = getConfig();
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        className="sr-only z-50 rounded-button bg-primary px-4 py-2 text-primary-foreground focus:not-sr-only focus:fixed focus:start-4 focus:top-4"
      >
        Skip to content
      </a>
      <AnnouncementBar bar={config.layout.announcementBar} />
      <Navbar config={config} />
      <main id="main" className="flex-1">
        {children}
      </main>
      <Footer config={config} />
      {config.features.cookieBanner && config.legal.cookies && (
        <CookieBanner text={config.legal.cookies} policyHref={config.legal.privacy ? "/legal/privacy" : undefined} />
      )}
    </div>
  );
}
