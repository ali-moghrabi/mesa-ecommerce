import type { OpeningHours } from "@/lib/opening-hours";

/** Shapes returned by /admin/settings/* (server/src/features/settings/settings.service.ts). */

export type Weekday = "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";

type Meta = {
  version: string | null;
  updatedAt: string | null;
  updatedBy: { id: string; name: string } | null;
};

export type AdminExchangeRate = Meta & {
  code: string;
  rate: number;
  roundTo: number;
  isDefault: boolean;
  history: { rate: number; at: string; by: { id: string; name: string } }[];
};

/** Kept under this name: the ported OpeningHoursForm imports it. */
export type AdminOpeningHours = Meta & { hours: OpeningHours | null };
export type AdminPickupHours = AdminOpeningHours;

export type AdminCalendar = Meta & {
  workingDays: Weekday[];
  holidays: { date: string; label: string }[];
};

export type AdminNotifications = Meta & {
  orderEmailRecipients: string[];
  lowStockRecipients: string[];
  whatsappAlerts: boolean;
};

/** "Rania H., today at 14:05" */
export function lastChanged(saved: Meta, timeZone: string): string | undefined {
  if (!saved.updatedAt) return undefined;
  const name = saved.updatedBy?.name || "an admin";
  const at = new Date(saved.updatedAt);
  const days = Math.floor((Date.now() - at.getTime()) / 86_400_000);
  const when =
    days <= 0
      ? `today at ${new Intl.DateTimeFormat("en-GB", { timeStyle: "short", timeZone }).format(at)}`
      : days === 1
        ? "yesterday"
        : days < 30
          ? `${days} days ago`
          : `on ${new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone }).format(at)}`;
  return `${name}, ${when}`;
}
