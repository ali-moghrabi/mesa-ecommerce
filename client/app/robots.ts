import type { MetadataRoute } from "next";
import { getConfig } from "@/config/loader";

/** Private and non-content routes are never crawled (SPEC §16). */
const PRIVATE_PATHS = ["/account", "/admin", "/cart", "/checkout", "/track", "/search", "/design", "/api"];

export default function robots(): MetadataRoute.Robots {
  const { seo } = getConfig();
  const production = process.env.VERCEL_ENV === "production";
  if (seo.noindex || !production) return { rules: [{ userAgent: "*", disallow: "/" }] };
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: PRIVATE_PATHS }],
    sitemap: `${seo.siteUrl}/sitemap.xml`,
    host: seo.siteUrl,
  };
}
