import type { Metadata, Viewport } from "next";
import { getConfig } from "@/config/loader";
import { generateThemeCss } from "@/config/generate-css";
import { fontVariables } from "@/config/fonts";
import { Providers } from "@/components/providers/theme-provider";
import { CONSENT_SCRIPT } from "@/lib/consent";
import "./globals.css";

export function generateMetadata(): Metadata {
  const { brand, seo } = getConfig();
  const title = seo.defaultTitle ?? brand.name;
  const indexable = process.env.VERCEL_ENV === "production" && !seo.noindex;
  return {
    metadataBase: new URL(seo.siteUrl),
    title: { default: title, template: seo.titleTemplate ?? `%s · ${brand.name}` },
    description: seo.defaultDescription,
    applicationName: brand.name,
    openGraph: {
      type: "website",
      siteName: brand.name,
      title,
      description: seo.defaultDescription,
      images: [{ url: `/${seo.ogImage}`, alt: seo.ogImageAlt ?? brand.name }],
      locale: seo.locale,
    },
    twitter: { card: "summary_large_image", site: seo.twitterHandle },
    robots: indexable ? undefined : { index: false, follow: false },
    verification: seo.verification ? { google: seo.verification.google, other: seo.verification.bing ? { "msvalidate.01": seo.verification.bing } : undefined } : undefined,
  };
}

export function generateViewport(): Viewport {
  const { theme } = getConfig();
  return {
    width: "device-width",
    initialScale: 1,
    viewportFit: "cover",
    themeColor: [
      { media: "(prefers-color-scheme: light)", color: theme.colors.light.background },
      { media: "(prefers-color-scheme: dark)", color: (theme.colors.dark ?? theme.colors.light).background },
    ],
    colorScheme: theme.mode === "both" ? "light dark" : theme.mode,
  };
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  const { theme, locale } = getConfig();
  // Shops with a single mode force it, so the visitor's OS setting can't flip the palette.
  const forcedTheme = theme.mode === "both" ? undefined : theme.mode;

  return (
    <html
      lang={locale.language}
      dir={locale.direction}
      data-button-style={theme.buttonStyle}
      className={`${fontVariables} ${forcedTheme === "dark" ? "dark" : ""}`}
      suppressHydrationWarning
    >
      <head>
        <style href="mesa-theme" precedence="default">
          {generateThemeCss(theme)}
        </style>
        <script dangerouslySetInnerHTML={{ __html: CONSENT_SCRIPT }} />
      </head>
      <body className="min-h-dvh">
        <Providers
          attribute="class"
          defaultTheme={forcedTheme ?? "system"}
          forcedTheme={forcedTheme}
          enableSystem={!forcedTheme}
          storageKey="mesa-theme"
          disableTransitionOnChange
        >
          {children}
        </Providers>
      </body>
    </html>
  );
}
