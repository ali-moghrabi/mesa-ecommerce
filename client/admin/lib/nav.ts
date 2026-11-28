import {
  hasPermission,
  type Permission,
  type Role,
} from "@/lib/auth/user-roles";

/** Admin navigation (SPEC §12.2). Items a role can't use are hidden. */
export type AdminIcon =
  | "overview"
  | "orders"
  | "products"
  | "categories"
  | "collections"
  | "brands"
  | "stock"
  | "discounts"
  | "customers"
  | "reviews"
  | "banners"
  | "gallery"
  | "messages"
  | "subscribers"
  | "qr"
  | "team"
  | "settings";

export type AdminNavItem = {
  id: AdminIcon;
  label: string;
  href: string;
  icon: AdminIcon;
};

export type AdminNavGroup = {
  id: string;
  label: string;
  items: AdminNavItem[];
};

export type NavContext = {
  features: Partial<Record<string, boolean>>;
};

type ItemDefinition = AdminNavItem & {
  anyOf: Permission[];
  when?: (ctx: NavContext) => boolean;
  /** The milestone that builds the page (PLAN.md); until then it shows a placeholder. */
  milestone?: string;
};

const feature = (name: string) => (ctx: NavContext) =>
  ctx.features[name] === true;

const ANY_TEAM: Permission[] = [
  "orders:view",
  "catalog:manage",
  "content:manage",
  "users:manage",
  "settings:manage",
];

const STRUCTURE: { id: string; label: string; items: ItemDefinition[] }[] = [
  {
    id: "sell",
    label: "Sell",
    items: [
      { id: "overview", label: "Overview", href: "/admin", icon: "overview", anyOf: ANY_TEAM, milestone: "M9" },
      { id: "orders", label: "Orders", href: "/admin/orders", icon: "orders", anyOf: ["orders:view"], milestone: "M4" },
      { id: "customers", label: "Customers", href: "/admin/customers", icon: "customers", anyOf: ["customers:view"], milestone: "M4" },
      { id: "discounts", label: "Discounts", href: "/admin/discounts", icon: "discounts", anyOf: ["discounts:manage"], milestone: "M6" },
    ],
  },
  {
    id: "catalog",
    label: "Products",
    items: [
      { id: "products", label: "Products", href: "/admin/products", icon: "products", anyOf: ["catalog:manage"], milestone: "M3" },
      { id: "categories", label: "Categories", href: "/admin/categories", icon: "categories", anyOf: ["catalog:manage"], milestone: "M3" },
      { id: "collections", label: "Collections", href: "/admin/collections", icon: "collections", anyOf: ["catalog:manage"], milestone: "M3" },
      { id: "brands", label: "Brands", href: "/admin/brands", icon: "brands", anyOf: ["catalog:manage"], milestone: "M3" },
      { id: "stock", label: "Stock log", href: "/admin/stock", icon: "stock", anyOf: ["stock:adjust"], milestone: "M5" },
      { id: "reviews", label: "Reviews", href: "/admin/reviews", icon: "reviews", anyOf: ["reviews:moderate"], when: feature("reviews"), milestone: "M8" },
    ],
  },
  {
    id: "content",
    label: "Content",
    items: [
      { id: "banners", label: "Banners", href: "/admin/banners", icon: "banners", anyOf: ["content:manage"], milestone: "M8" },
      { id: "gallery", label: "Gallery", href: "/admin/gallery", icon: "gallery", anyOf: ["content:manage"], milestone: "M8" },
      { id: "messages", label: "Messages", href: "/admin/messages", icon: "messages", anyOf: ["content:manage"], milestone: "M8" },
      { id: "subscribers", label: "Newsletter", href: "/admin/newsletter", icon: "subscribers", anyOf: ["content:manage"], when: feature("newsletter"), milestone: "M8" },
      { id: "qr", label: "QR codes", href: "/admin/qr", icon: "qr", anyOf: ANY_TEAM, milestone: "M8" },
    ],
  },
  {
    id: "admin",
    label: "Administration",
    items: [
      { id: "team", label: "Team", href: "/admin/team", icon: "team", anyOf: ["users:manage"] },
      { id: "settings", label: "Settings", href: "/admin/settings", icon: "settings", anyOf: ["settings:manage"] },
    ],
  },
];

export function buildAdminNav(role: Role | undefined, ctx: NavContext): AdminNavGroup[] {
  return STRUCTURE.map((group) => ({
    id: group.id,
    label: group.label,
    items: group.items
      .filter((item) => item.anyOf.some((permission) => hasPermission(role, permission)))
      .filter((item) => !item.when || item.when(ctx))
      .map(({ id, label, href, icon }) => ({ id, label, href, icon })),
  })).filter((group) => group.items.length > 0);
}

/** A section that exists in the nav but whose page arrives in a later milestone. */
export function placeholderSection(slug: string) {
  for (const group of STRUCTURE)
    for (const item of group.items)
      if (item.href === `/admin/${slug}` && item.milestone)
        return { label: item.label, milestone: item.milestone, anyOf: item.anyOf };
  return null;
}

export function isActiveHref(pathname: string, href: string): boolean {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(`${href}/`);
}

export const SIDEBAR_COOKIE = "mesa-admin-sidebar";
