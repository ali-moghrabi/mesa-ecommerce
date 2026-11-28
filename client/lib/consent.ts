/** Cookie-consent choice ("all" | "essential"), stored first-party so the server can read it (M9 analytics). */
export const CONSENT_COOKIE = "mesa-consent";

/**
 * Runs in <head> before paint: marks <html data-consent> when a choice is already stored, so CSS
 * hides the banner without a flash. The banner itself is in the server HTML (painted with the
 * page) instead of popping in after hydration, where it used to become a late LCP element.
 */
export const CONSENT_SCRIPT = `document.cookie.indexOf("${CONSENT_COOKIE}=")>-1&&document.documentElement.setAttribute("data-consent","")`;
