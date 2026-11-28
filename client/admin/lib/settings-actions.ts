"use server";

import { updateTag } from "next/cache";
import { requireTeam } from "@/lib/auth/get-user";
import { hoursIssues, type OpeningHours } from "@/lib/opening-hours";
import { EXCHANGE_RATE_TAG, PICKUP_HOURS_TAG } from "@/lib/shop-settings";
import { adminFetch, type ApiResult } from "./api";
import type {
  AdminCalendar,
  AdminExchangeRate,
  AdminNotifications,
  AdminPickupHours,
  Weekday,
} from "./settings";

/** Saves the LBP rate; the storefront's price lines update on the next request. */
export async function saveExchangeRate(rate: number, version: string | null): Promise<ApiResult<AdminExchangeRate>> {
  await requireTeam("settings:manage");
  if (!Number.isFinite(rate) || rate <= 0)
    return { ok: false, status: 400, message: "Enter a rate above 0", fieldErrors: { rate: "Enter a rate above 0" } };
  const result = await adminFetch<AdminExchangeRate>("/admin/settings/exchange-rate", {
    method: "PATCH",
    body: { rate, version },
  });
  if (result.ok) updateTag(EXCHANGE_RATE_TAG);
  return result;
}

/** The template's opening-hours editor, used for store pickup hours. */
export async function saveOpeningHours(hours: OpeningHours, version: string | null): Promise<ApiResult<AdminPickupHours>> {
  await requireTeam("settings:manage");
  const issues = hoursIssues(hours);
  if (Object.keys(issues).length)
    return { ok: false, status: 400, message: "Please fix the highlighted hours", fieldErrors: issues };
  const result = await adminFetch<AdminPickupHours>("/admin/settings/pickup-hours", {
    method: "PATCH",
    body: { hours, version },
  });
  if (result.ok) updateTag(PICKUP_HOURS_TAG);
  return result;
}

export async function saveCalendar(
  workingDays: Weekday[],
  holidays: { date: string; label: string }[],
  version: string | null,
): Promise<ApiResult<AdminCalendar>> {
  await requireTeam("settings:manage");
  return adminFetch<AdminCalendar>("/admin/settings/calendar", {
    method: "PATCH",
    body: { workingDays, holidays, version },
  });
}

export async function saveNotifications(
  values: { orderEmailRecipients: string[]; lowStockRecipients: string[]; whatsappAlerts: boolean },
  version: string | null,
): Promise<ApiResult<AdminNotifications>> {
  await requireTeam("settings:manage");
  return adminFetch<AdminNotifications>("/admin/settings/notifications", {
    method: "PATCH",
    body: { ...values, version },
  });
}
