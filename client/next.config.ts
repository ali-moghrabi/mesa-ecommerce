import type { NextConfig } from "next";

const media = process.env.NEXT_PUBLIC_MEDIA_URL ? new URL(process.env.NEXT_PUBLIC_MEDIA_URL) : null;

// Runtime env the storefront needs (see .env.example). A warning, not an error, so CI builds without
// secrets still work; sign-in fails with a clear message if one is missing (lib/auth/session-options.ts).
const missingEnv = [
  ["IRON_SESSION_PASSWORD", "sign-in will fail"],
  ["API_PROXY_SECRET", "the API rate-limits all visitors as one"],
].filter(([name]) => !process.env[name] && !(name === "API_PROXY_SECRET" && process.env.NODE_ENV !== "production"));
const missingApi = !process.env.API_URL && !process.env.NEXT_PUBLIC_API_URL;
if (missingEnv.length || missingApi)
  console.warn(
    `\n[MESA] Missing env (client/.env.local or Vercel):\n${[
      ...missingEnv.map(([name, effect]) => `  - ${name}: ${effect}`),
      ...(missingApi ? ["  - API_URL / NEXT_PUBLIC_API_URL: nothing that talks to the API will work"] : []),
    ].join("\n")}\n`,
  );

const upgrade = process.env.NODE_ENV === "production" ? "; upgrade-insecure-requests" : "";

// Same security headers as mesa-template.
const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=31536000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  { key: "Content-Security-Policy", value: `object-src 'none'; base-uri 'self'; frame-ancestors 'none'${upgrade}` },
];

const staticCache = [{ key: "Cache-Control", value: "public, max-age=86400, stale-while-revalidate=604800" }];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // The floating dev badge overlaps storefront screenshots.
  devIndicators: false,
  reactCompiler: true,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    remotePatterns: media ? [{ protocol: "https", hostname: media.hostname, pathname: "/**" }] : [],
    formats: ["image/avif", "image/webp"],
    qualities: [75, 90],
    minimumCacheTTL: 2_678_400,
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/site/:path*", headers: staticCache },
      { source: "/design/:path*", headers: staticCache },
    ];
  },
};

export default nextConfig;
