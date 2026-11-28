import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { RotateCw, TriangleAlert } from "lucide-react";
import { getConfig } from "@/config/loader";
import { requireUser } from "@/lib/auth/get-user";
import { canAccessAdmin } from "@/lib/auth/user-roles";
import { adminFetch } from "@/admin/lib/api";
import type { Account as AccountData } from "@/lib/account";
import { AccountView } from "@/components/account/AccountView";
import QueryWrapper from "@/components/providers/query-wrapper";
import { Toaster } from "@/components/ui/toast";

export const metadata: Metadata = { title: "Your account", robots: { index: false } };

const ROLE_LABELS: Record<string, string> = {
  staff: "Staff",
  manager: "Manager",
  admin: "Admin",
};

type Props = { searchParams: Promise<{ setup?: string; twofa?: string }> };

/** Per-request (session cookie), so it renders inside Suspense (Cache Components). */
export default function AccountPage(props: Props) {
  return (
    <Suspense fallback={<div className="min-h-[60dvh]" />}>
      <Account {...props} />
    </Suspense>
  );
}

async function Account({ searchParams }: Props) {
  await requireUser();
  const { setup, twofa } = await searchParams;
  const { business, brand, shipping } = getConfig();
  const result = await adminFetch<AccountData>("/account");

  if (!result.ok) {
    return (
      <div
        className="min-h-[60dvh] bg-background px-(--pad) pt-16 pb-24 text-foreground [--pad:clamp(1.1rem,4vw,3.5rem)]"
      >
        <div className="mx-auto flex max-w-xl flex-col items-center rounded-[calc(var(--radius)*2)] border border-foreground/10 bg-muted px-6 py-14 text-center">
          <span className="grid size-14 place-items-center rounded-full bg-background text-foreground/60 shadow-sm">
            <TriangleAlert className="size-6" />
          </span>
          <p className="mt-5 text-xl font-medium">
            Your account didn&apos;t load
          </p>
          <p className="mt-1.5 max-w-sm text-pretty text-foreground/65">
            {result.message}
          </p>
          <Link
            href="/account"
            prefetch={false}
            className="mt-6 inline-flex h-11 items-center gap-2 rounded-full bg-foreground px-5 font-semibold text-background transition-opacity hover:opacity-90"
          >
            <RotateCw className="size-4" /> Try again
          </Link>
        </div>
      </div>
    );
  }

  const account = result.data;
  const timeZone = business.timezone;
  const memberSince = new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone,
  }).format(new Date(account.createdAt));
  const lastSignIn = account.lastLoginAt
    ? new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hourCycle: "h23",
        timeZone,
      })
        .format(new Date(account.lastLoginAt))
        .replace(",", " at")
    : undefined;

  return (
    <QueryWrapper>
      <AccountView
        account={account}
        memberSince={memberSince}
        lastSignIn={lastSignIn}
        brandName={brand.name}
        setupTwoFactor={setup === "2fa"}
        guideTwoFactor={twofa === "guide"}
        features={{ ordering: false /* M4 */ }}
        zones={(shipping.delivery?.zones ?? [])
          .filter((z) => z.isActive)
          .map((z) => ({ id: z.id, name: z.name }))}
        team={
          canAccessAdmin(account.role)
            ? { roleLabel: ROLE_LABELS[account.role] ?? "Team" }
            : null
        }
      />
      <Toaster />
    </QueryWrapper>
  );
}
