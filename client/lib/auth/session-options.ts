import { SESSION_HINT_COOKIE } from "@/constants/constants";
import { SessionOptions } from "iron-session";

/**
 * The secret that seals the signed-in user cookie. Read lazily (on first sign-in or session
 * read), so a missing value fails with a clear message instead of iron-session's
 * "Cannot convert undefined or null to object" deep inside the proxy.
 */
function sessionPassword(): string {
  const password = process.env.IRON_SESSION_PASSWORD;
  if (!password || password.length < 32)
    throw new Error(
      `[MESA] IRON_SESSION_PASSWORD is ${password ? "shorter than 32 characters" : "not set"}. ` +
        "Add 32+ random characters to client/.env.local (Vercel: project env vars) and restart the dev server. " +
        'Generate one with: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'base64url\'))"',
    );
  return password;
}

export const sessionOptions: SessionOptions = {
  get password() {
    return sessionPassword();
  },
  cookieName: SESSION_HINT_COOKIE,
  cookieOptions: {
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    httpOnly: true,
    path: "/",
  },
};
