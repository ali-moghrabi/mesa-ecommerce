"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation } from "@tanstack/react-query";
import { Bell, CalendarDays, Check, CircleAlert, Coins, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Section, Switch } from "@/admin/components/shared/FormParts";
import { saveCalendar, saveExchangeRate, saveNotifications } from "@/admin/lib/settings-actions";
import type { AdminCalendar, AdminExchangeRate, AdminNotifications, Weekday } from "@/admin/lib/settings";
import type { ApiResult } from "@/admin/lib/api";
import { formatSecondary } from "@/lib/money";

const DAY_LABELS: [Weekday, string][] = [
  ["monday", "Mon"],
  ["tuesday", "Tue"],
  ["wednesday", "Wed"],
  ["thursday", "Thu"],
  ["friday", "Fri"],
  ["saturday", "Sat"],
  ["sunday", "Sun"],
];

/** Save status line shared by the forms: saved / conflict / error. */
function useSave<T extends { version: string | null }>(initialVersion: string | null) {
  const router = useRouter();
  const [version, setVersion] = useState(initialVersion);
  const [state, setState] = useState<{ kind: "idle" | "saved" | "error" | "conflict"; message?: string }>({ kind: "idle" });
  const [errors, setErrors] = useState<Record<string, string>>({});

  const mutation = useMutation({
    mutationFn: (run: (version: string | null) => Promise<ApiResult<T>>) => run(version),
    onSuccess: (result) => {
      if (result.ok) {
        setVersion(result.data.version);
        setErrors({});
        setState({ kind: "saved" });
        router.refresh();
      } else if (result.status === 409) setState({ kind: "conflict", message: result.message });
      else {
        setErrors(result.fieldErrors ?? {});
        setState({ kind: "error", message: result.message });
      }
    },
    onError: () => setState({ kind: "error", message: "Couldn't save. Check your connection and try again." }),
  });

  const status =
    state.kind === "saved" ? (
      <span className="inline-flex items-center gap-1.5 text-sm text-success">
        <Check className="size-4" /> Saved
      </span>
    ) : state.kind === "conflict" ? (
      <span className="inline-flex items-center gap-1.5 text-sm text-destructive">
        <CircleAlert className="size-4" /> {state.message}{" "}
        <button type="button" className="underline" onClick={() => location.reload()}>
          Reload
        </button>
      </span>
    ) : state.kind === "error" ? (
      <span className="inline-flex items-center gap-1.5 text-sm text-destructive" role="alert">
        <CircleAlert className="size-4" /> {state.message}
      </span>
    ) : null;

  return { save: mutation.mutate, saving: mutation.isPending, status, errors, touched: () => setState({ kind: "idle" }) };
}

function Footer({ saving, status, lastChanged }: { saving: boolean; status: React.ReactNode; lastChanged?: string }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border/70 pt-4">
      <div aria-live="polite" className="min-h-5 text-xs text-muted-foreground">
        {status ?? (lastChanged ? `Last changed by ${lastChanged}` : null)}
      </div>
      <Button type="submit" size="sm" loading={saving}>
        Save
      </Button>
    </div>
  );
}

// ── Exchange rate ──

export function ExchangeRateForm({
  saved,
  primaryCode,
  lastChanged,
}: {
  saved: AdminExchangeRate;
  primaryCode: string;
  lastChanged?: string;
}) {
  const [rate, setRate] = useState(String(saved.rate));
  const { save, saving, status, errors, touched } = useSave<AdminExchangeRate>(saved.version);
  const parsed = Number(rate.replace(/,/g, ""));
  const valid = Number.isFinite(parsed) && parsed > 0;

  return (
    <Section
      icon={<Coins className="size-4.5" />}
      title="Exchange rate"
      description={`${saved.code} per 1 ${primaryCode}. Used for the ${saved.code} prices on the website and for cash payments in ${saved.code}.`}
    >
      <form
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) save((version) => saveExchangeRate(parsed, version));
        }}
      >
        <div className="grid gap-2 sm:max-w-xs">
          <label htmlFor="rate" className="text-sm font-medium">
            1 {primaryCode} =
          </label>
          <div className="relative">
            <Input
              id="rate"
              inputMode="decimal"
              value={rate}
              onChange={(e) => {
                setRate(e.target.value);
                touched();
              }}
              aria-invalid={!valid || !!errors.rate || undefined}
              aria-describedby="rate-hint"
              className="pe-14 tabular-nums"
            />
            <span className="pointer-events-none absolute end-4 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
              {saved.code}
            </span>
          </div>
          <p id="rate-hint" className="text-xs text-muted-foreground">
            {valid
              ? `A $45.00 item shows as ≈ ${formatSecondary(4500, { code: saved.code, rate: parsed, roundTo: saved.roundTo })}`
              : "Enter a number above 0"}
            {saved.isDefault && " · Not saved yet: the website uses the starting rate from setup."}
          </p>
        </div>

        {saved.history.length > 0 && (
          <details className="text-sm">
            <summary className="cursor-pointer text-muted-foreground">History ({saved.history.length})</summary>
            <ul className="mt-2 grid gap-1 tabular-nums">
              {saved.history.slice(0, 10).map((h) => (
                <li key={h.at} className="flex justify-between gap-4 border-b border-border/60 py-1">
                  <span>{h.rate.toLocaleString("en-US")}</span>
                  <span className="text-muted-foreground">
                    {h.by.name} · {new Date(h.at).toLocaleDateString("en-GB", { dateStyle: "medium" })}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}

        <Footer saving={saving} status={status} lastChanged={lastChanged} />
      </form>
    </Section>
  );
}

// ── Working days & holidays ──

export function CalendarForm({ saved, lastChanged }: { saved: AdminCalendar; lastChanged?: string }) {
  const [days, setDays] = useState<Weekday[]>(saved.workingDays);
  const [holidays, setHolidays] = useState(saved.holidays);
  const { save, saving, status, errors, touched } = useSave<AdminCalendar>(saved.version);

  const toggle = (d: Weekday) => {
    setDays((cur) => (cur.includes(d) ? cur.filter((x) => x !== d) : [...cur, d]));
    touched();
  };

  return (
    <Section
      icon={<CalendarDays className="size-4.5" />}
      title="Working days & holidays"
      description="Made-to-order lead times count working days only, so delivery estimates skip the days you're closed."
    >
      <form
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          save((version) => saveCalendar(days, holidays, version));
        }}
      >
        <fieldset className="grid gap-2">
          <legend className="mb-2 text-sm font-medium">Working days</legend>
          <div className="flex flex-wrap gap-2">
            {DAY_LABELS.map(([d, label]) => (
              <label
                key={d}
                className="inline-flex h-10 min-w-14 cursor-pointer items-center justify-center rounded-lg border border-input px-3 text-sm transition-colors has-checked:border-foreground has-checked:bg-foreground has-checked:text-background has-focus-visible:ring-3 has-focus-visible:ring-ring/30"
              >
                <input type="checkbox" className="sr-only" checked={days.includes(d)} onChange={() => toggle(d)} />
                {label}
              </label>
            ))}
          </div>
          {errors.workingDays && <p className="text-sm text-destructive">{errors.workingDays}</p>}
        </fieldset>

        <fieldset className="grid gap-3">
          <legend className="mb-2 text-sm font-medium">Holidays and closures</legend>
          {holidays.length === 0 && <p className="text-sm text-muted-foreground">None yet.</p>}
          {holidays.map((h, i) => (
            <div key={i} className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[11rem_1fr_auto]">
              <Input
                type="date"
                aria-label="Date"
                value={h.date}
                aria-invalid={!!errors[`holidays.${i}.date`] || undefined}
                onChange={(e) => {
                  setHolidays((cur) => cur.map((x, j) => (j === i ? { ...x, date: e.target.value } : x)));
                  touched();
                }}
                className="h-10"
              />
              <Input
                aria-label="Label"
                placeholder="e.g. Independence Day"
                value={h.label}
                maxLength={60}
                onChange={(e) => {
                  setHolidays((cur) => cur.map((x, j) => (j === i ? { ...x, label: e.target.value } : x)));
                  touched();
                }}
                className="order-3 col-span-2 h-10 sm:order-none sm:col-span-1"
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={`Remove ${h.label || h.date || "holiday"}`}
                onClick={() => {
                  setHolidays((cur) => cur.filter((_, j) => j !== i));
                  touched();
                }}
              >
                <Trash2 />
              </Button>
              {errors[`holidays.${i}.date`] && (
                <p className="col-span-full text-sm text-destructive">{errors[`holidays.${i}.date`]}</p>
              )}
            </div>
          ))}
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="justify-self-start"
            onClick={() => setHolidays((cur) => [...cur, { date: "", label: "" }])}
          >
            <Plus /> Add a date
          </Button>
        </fieldset>

        <Footer saving={saving} status={status} lastChanged={lastChanged} />
      </form>
    </Section>
  );
}

// ── Notifications ──

const parseEmails = (text: string) =>
  text
    .split(/[\s,;]+/)
    .map((e) => e.trim())
    .filter(Boolean);

export function NotificationsForm({ saved, lastChanged }: { saved: AdminNotifications; lastChanged?: string }) {
  const [orders, setOrders] = useState(saved.orderEmailRecipients.join(", "));
  const [stock, setStock] = useState(saved.lowStockRecipients.join(", "));
  const [whatsapp, setWhatsapp] = useState(saved.whatsappAlerts);
  const { save, saving, status, errors, touched } = useSave<AdminNotifications>(saved.version);

  return (
    <Section icon={<Bell className="size-4.5" />} title="Notifications" description="Who hears about new orders and low stock.">
      <form
        className="grid gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          save((version) =>
            saveNotifications(
              { orderEmailRecipients: parseEmails(orders), lowStockRecipients: parseEmails(stock), whatsappAlerts: whatsapp },
              version,
            ),
          );
        }}
      >
        {(
          [
            ["orders", "New-order emails", orders, setOrders, errors.orderEmailRecipients],
            ["stock", "Daily low-stock digest", stock, setStock, errors.lowStockRecipients],
          ] as const
        ).map(([id, label, value, set, error]) => (
          <div key={id} className="grid gap-2">
            <label htmlFor={`n-${id}`} className="text-sm font-medium">
              {label}
            </label>
            <Input
              id={`n-${id}`}
              value={value}
              placeholder="owner@shop.com, orders@shop.com"
              onChange={(e) => {
                set(e.target.value);
                touched();
              }}
              aria-invalid={!!error || undefined}
            />
            <p className={error ? "text-sm text-destructive" : "text-xs text-muted-foreground"}>
              {error ?? "Separate addresses with commas. Up to 10."}
            </p>
          </div>
        ))}
        <div className="flex items-center justify-between gap-4">
          <div>
            <p id="wa-label" className="text-sm font-medium">
              WhatsApp alerts for new orders
            </p>
            <p className="text-xs text-muted-foreground">Sent to the numbers set up on the server (CallMeBot).</p>
          </div>
          <Switch
            checked={whatsapp}
            labelledBy="wa-label"
            onChange={(v) => {
              setWhatsapp(v);
              touched();
            }}
          />
        </div>
        <Footer saving={saving} status={status} lastChanged={lastChanged} />
      </form>
    </Section>
  );
}
