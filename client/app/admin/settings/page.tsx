import type { Metadata } from "next";
import { Suspense } from "react";
import { TriangleAlert } from "lucide-react";
import { getConfig } from "@/config/loader";
import { requireTeam } from "@/lib/auth/get-user";
import { DAYS, type OpeningHours } from "@/lib/opening-hours";
import { adminFetch } from "@/admin/lib/api";
import {
  lastChanged,
  type AdminCalendar,
  type AdminExchangeRate,
  type AdminNotifications,
  type AdminPickupHours,
} from "@/admin/lib/settings";
import { AdminPage } from "@/admin/components/layout/AdminPage";
import { OpeningHoursForm } from "@/admin/components/settings/OpeningHoursForm";
import { CalendarForm, ExchangeRateForm, NotificationsForm } from "@/admin/components/settings/SettingsForms";

export const metadata: Metadata = { title: "Settings" };

/** Shop settings stored in the DB (SPEC §12.7). Layout and rules stay in config.json. */
export default function SettingsPage() {
  return (
    <AdminPage title="Settings" description="Changes go live as soon as you save.">
      <Suspense fallback={<p className="text-sm text-muted-foreground">Loading…</p>}>
        <SettingsSections />
      </Suspense>
    </AdminPage>
  );
}

const suggestedPickupWeek = (timezone: string): OpeningHours => ({
  timezone,
  weekly: DAYS.map((day) => ({ day, shifts: day === "sunday" ? [] : [{ open: "10:00", close: "19:00" }] })),
  exceptions: [],
});

async function SettingsSections() {
  await requireTeam("settings:manage");
  const { business, currency, shipping } = getConfig();
  const tz = business.timezone;
  const [rate, hours, calendar, notifications] = await Promise.all([
    adminFetch<AdminExchangeRate | null>("/admin/settings/exchange-rate"),
    adminFetch<AdminPickupHours>("/admin/settings/pickup-hours"),
    adminFetch<AdminCalendar>("/admin/settings/calendar"),
    adminFetch<AdminNotifications>("/admin/settings/notifications"),
  ]);
  const failed = [rate, hours, calendar, notifications].find((r) => !r.ok);
  if (failed && !failed.ok)
    return (
      <div role="alert" className="flex items-start gap-3 rounded-xl border border-destructive/30 bg-destructive/10 p-5 text-destructive">
        <TriangleAlert className="mt-0.5 size-5 shrink-0" />
        <div>
          <p className="font-semibold">The settings didn&apos;t load</p>
          <p className="mt-0.5 text-sm">{failed.message}</p>
        </div>
      </div>
    );

  return (
    <div className="grid gap-6">
      {rate.ok && rate.data && (
        <ExchangeRateForm
          key={`rate-${rate.data.version ?? "default"}`}
          saved={rate.data}
          primaryCode={currency.primary.code}
          lastChanged={lastChanged(rate.data, tz)}
        />
      )}
      {shipping.pickup && hours.ok && (
        <OpeningHoursForm
          key={`hours-${hours.data.version ?? "default"}`}
          saved={hours.data}
          starting={hours.data.hours ?? suggestedPickupWeek(tz)}
          source={hours.data.hours ? "saved" : "suggested"}
          lastChanged={lastChanged(hours.data, tz)}
        />
      )}
      {calendar.ok && <CalendarForm key={`calendar-${calendar.data.version ?? "default"}`} saved={calendar.data} lastChanged={lastChanged(calendar.data, tz)} />}
      {notifications.ok && (
        <NotificationsForm
          key={`notifications-${notifications.data.version ?? "default"}`}
          saved={notifications.data}
          lastChanged={lastChanged(notifications.data, tz)}
        />
      )}
    </div>
  );
}
