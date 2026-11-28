import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowRight } from "lucide-react";
import { requireTeam } from "@/lib/auth/get-user";
import { buildAdminNav } from "@/admin/lib/nav";
import { getConfig } from "@/config/loader";
import { AdminPage } from "@/admin/components/layout/AdminPage";

// A layout's title template skips the page in its own segment, so this one is absolute.
export const metadata: Metadata = { title: { absolute: "Overview · Admin" } };

/** Overview. Sales analytics arrive in M9 (SPEC §12.3); for now: a welcome and shortcuts. */
export default function AdminOverviewPage() {
  return (
    <Suspense>
      <Overview />
    </Suspense>
  );
}

async function Overview() {
  const user = await requireTeam();
  const groups = buildAdminNav(user.role, { features: getConfig().features }).filter((g) => g.id !== "sell");

  return (
    <AdminPage title={`Hello, ${user.firstName}`} description="Sales figures, orders to confirm and low stock will show here as the shop grows.">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {groups.map((group) => (
          <section key={group.id} className="rounded-xl border border-border bg-card p-5">
            <h2 className="mb-3 font-sans text-sm font-semibold tracking-normal normal-case">{group.label}</h2>
            <ul className="grid gap-1">
              {group.items.map((item) => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="group flex items-center justify-between rounded-md px-2 py-1.5 text-sm hover:bg-secondary"
                  >
                    {item.label}
                    <ArrowRight className="size-4 opacity-0 transition-opacity group-hover:opacity-60" />
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </AdminPage>
  );
}
