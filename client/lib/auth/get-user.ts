import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { sessionOptions } from "@/lib/auth/session-options";
import { readCachedUser } from "@/lib/auth/user-cache";
import { FALLBACK_ROUTE, SIGN_IN_ROUTE } from "@/lib/auth/routes";
import {
  canAccessAdmin,
  hasPermission,
  type Permission,
} from "@/lib/auth/user-roles";

export const getUserSession = cache(async (): Promise<IUser | null> => {
  // iron-session reads the clock (Date.now) to check expiry: mark this as request-time work.
  await connection();
  const sealed = (await cookies()).get(sessionOptions.cookieName)?.value;
  return (await readCachedUser(sealed))?.user ?? null;
});

export async function requireUser(): Promise<IUser> {
  const user = await getUserSession();
  // The proxy already sends signed-out visitors to /sign-in?next=…; this is the backstop.
  if (!user) redirect(SIGN_IN_ROUTE);
  return user;
}

export async function requireTeam(permission?: Permission): Promise<IUser> {
  const user = await requireUser();
  if (!canAccessAdmin(user.role)) redirect(FALLBACK_ROUTE);
  if (permission && !hasPermission(user.role, permission)) redirect("/admin");
  return user;
}
