export const PROTECTED_ROUTES: readonly string[] = ["/account"];

export const GUEST_ONLY_ROUTES: readonly string[] = [
  "/forgot-password",
  "/reset-password",
];

export const ADMIN_ROUTE = "/admin";

export const FALLBACK_ROUTE = "/";

export const SIGN_IN_ROUTE = "/sign-in";

/** /sign-in?next=<where they were going> */
export const signInHref = (next: string) => `${SIGN_IN_ROUTE}?next=${encodeURIComponent(next)}`;

export function isMatch(pathname: string, routes: readonly string[]): boolean {
  return routes.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );
}

/** Only same-site paths are allowed as "next" (no open redirect via //evil.com or /\evil.com). */
export const safeNext = (next: string | undefined) =>
  next && next.startsWith("/") && !next.startsWith("//") && !next.startsWith("/\\") ? next : "/account";
