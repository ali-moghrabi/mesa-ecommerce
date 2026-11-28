export const ROLES = ["customer", "staff", "manager", "admin"] as const;
export type Role = (typeof ROLES)[number];

/** SPEC §12.1. Copy of server/lib/constants/roles.ts: keep the two identical. */
export const PERMISSIONS = [
  "orders:view", //        see orders and the customers on them
  "orders:manage", //      confirm, pack, ship, deliver, cancel unpaid/COD, mark transfers paid, print slips
  "orders:edit", //        edit lines and prices, cancel paid orders, refunds, returns
  "stock:adjust", //       manual stock adjustments
  "catalog:manage", //     products, variants, categories, collections, brands
  "discounts:manage", //   sales, buy X get Y, codes
  "reviews:moderate", //   approve, reject and reply to reviews
  "customers:view", //     customer list and blocklist
  "customers:manage", //   block and unblock contacts
  "content:manage", //     banners, gallery, messages, newsletter, announcement
  "analytics:view", //     sales figures on the overview
  "users:manage", //       the team: list users, change roles, disable accounts
  "settings:manage", //    exchange rate, pickup hours, working days, invoice settings
] as const;
export type Permission = (typeof PERMISSIONS)[number];

const STAFF: Permission[] = [
  "orders:view",
  "orders:manage",
  "stock:adjust",
  "customers:view",
];
const MANAGER: Permission[] = [
  ...STAFF,
  "catalog:manage",
  "discounts:manage",
  "reviews:moderate",
  "customers:manage",
  "content:manage",
  "analytics:view",
];

/**
 *  customer: a shopper with an account. No access to the admin panel.
 *  staff:    packs and ships: orders, COD confirmation calls, stock counts.
 *  manager:  runs the shop: catalog, discounts, reviews, content, sees the sales.
 *  admin:    the owner. Everything, including order edits/refunds, the team and settings.
 */
export const ROLE_PERMISSIONS: Record<Role, readonly Permission[]> = {
  customer: [],
  staff: STAFF,
  manager: MANAGER,
  admin: PERMISSIONS,
};

export function hasPermission(
  role: Role | undefined,
  permission: Permission,
): boolean {
  return !!role && ROLE_PERMISSIONS[role]?.includes(permission) === true;
}

export function hasAllPermissions(
  role: Role | undefined,
  permissions: readonly Permission[],
): boolean {
  return permissions.every((permission) => hasPermission(role, permission));
}

export function canAccessAdmin(role: Role | undefined): boolean {
  return !!role && (ROLE_PERMISSIONS[role]?.length ?? 0) > 0;
}

export const ROLE_RANK: Record<Role, number> = {
  customer: 0,
  staff: 1,
  manager: 2,
  admin: 3,
};
