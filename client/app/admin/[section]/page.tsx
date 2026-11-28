import type { Metadata } from "next";
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { Hammer } from "lucide-react";
import { requireTeam } from "@/lib/auth/get-user";
import { hasPermission } from "@/lib/auth/user-roles";
import { placeholderSection } from "@/admin/lib/nav";
import { AdminPage } from "@/admin/components/layout/AdminPage";

/**
 * Admin sections that are in the navigation but built in a later milestone (PLAN.md).
 * Real pages (e.g. app/admin/team) take precedence over this dynamic route.
 */
export async function generateMetadata({ params }: PageProps<"/admin/[section]">): Promise<Metadata> {
  const section = placeholderSection((await params).section);
  return { title: section?.label ?? "Not found" };
}

export default function PlaceholderSectionPage(props: PageProps<"/admin/[section]">) {
  return (
    <Suspense>
      <Placeholder {...props} />
    </Suspense>
  );
}

async function Placeholder({ params }: PageProps<"/admin/[section]">) {
  const section = placeholderSection((await params).section);
  if (!section) notFound();
  const user = await requireTeam();
  if (!section.anyOf.some((p) => hasPermission(user.role, p))) notFound();

  return (
    <AdminPage title={section.label}>
      <div className="grid justify-items-center gap-3 rounded-xl border border-dashed border-border px-6 py-16 text-center">
        <Hammer className="size-6 text-muted-foreground" aria-hidden />
        <p className="font-medium">Coming in milestone {section.milestone.slice(1)}</p>
        <p className="max-w-sm text-sm text-muted-foreground">
          This part of the admin is planned and will appear here once it&apos;s built.
        </p>
      </div>
    </AdminPage>
  );
}
