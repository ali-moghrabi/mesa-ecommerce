import type { Metadata } from "next";
import { Suspense, type ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getConfig } from "@/config/loader";
import { requireTeam } from "@/lib/auth/get-user";
import { AdminShell } from "@/admin/components/layout/AdminShell";
import { buildAdminNav, SIDEBAR_COOKIE } from "@/admin/lib/nav";
import QueryWrapper from "@/components/providers/query-wrapper";
import { Toaster } from "@/components/ui/toast";

export const metadata: Metadata = {
  title: { default: "Admin", template: "%s · Admin" },
  robots: { index: false, follow: false },
};

/**
 * Admin shell (SPEC §12.2). Team members only; team roles that must use two-step sign-in
 * are sent to their account page first. Everything here is per-request (cookies), so it
 * renders inside Suspense (Cache Components).
 */
export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-background" />}>
      <AdminFrame>{children}</AdminFrame>
    </Suspense>
  );
}

async function AdminFrame({ children }: { children: ReactNode }) {
  const user = await requireTeam();
  const mfa = user as IUser & { mfaRequired?: boolean; mfaEnabled?: boolean };
  if (mfa.mfaRequired && !mfa.mfaEnabled) redirect("/account?setup=2fa#two-step");

  const config = getConfig();
  const collapsed = (await cookies()).get(SIDEBAR_COOKIE)?.value === "collapsed";
  const groups = buildAdminNav(user.role, { features: config.features });

  return (
    <QueryWrapper>
      <AdminShell brandName={config.brand.name} user={user} groups={groups} initialCollapsed={collapsed}>
        {children}
      </AdminShell>
      <Toaster />
    </QueryWrapper>
  );
}
