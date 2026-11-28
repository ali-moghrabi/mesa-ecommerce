"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { MapPin, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Field } from "@/components/ui/field";
import { Checkbox, Input, Select, Textarea } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import {
  addressLine,
  addressSchema,
  emptyAddress,
  MAX_ADDRESSES,
  type Address,
  type AddressValues,
  type Zone,
} from "@/lib/addresses";
import { deleteAddress, listAddresses, makeDefaultAddress, saveAddress } from "@/lib/actions/address.actions";
import type { ApiResult } from "@/admin/lib/api";
import { Section } from "./AccountSection";

const KEY = ["account", "addresses"];

async function unwrap<T>(p: Promise<ApiResult<T>>): Promise<T> {
  const r = await p;
  if (!r.ok) throw Object.assign(new Error(r.message), { fieldErrors: r.fieldErrors });
  return r.data;
}

/** Saved delivery addresses (≤10, one default), used to prefill checkout (M4). */
export function AddressBook({ zones, recipient, phone }: { zones: Zone[]; recipient: string; phone: string }) {
  const client = useQueryClient();
  const query = useQuery({ queryKey: KEY, queryFn: () => unwrap(listAddresses()) });
  const [editing, setEditing] = useState<Address | "new" | null>(null);
  const [error, setError] = useState<string | null>(null);

  const update = (list: Address[]) => client.setQueryData(KEY, list);
  const act = useMutation({
    mutationFn: (run: () => Promise<ApiResult<Address[]>>) => unwrap(run()),
    onMutate: () => setError(null),
    onSuccess: update,
    onError: (e) => setError(e.message),
  });

  const list = query.data ?? [];
  const full = list.length >= MAX_ADDRESSES;

  return (
    <Section
      id="addresses"
      title="Addresses"
      description="Saved here, picked in one tap at checkout."
      footer={
        editing === null && (
          <>
            <p className="text-sm text-muted-foreground">
              {list.length} of {MAX_ADDRESSES}
            </p>
            <Button variant="outline" size="sm" disabled={full || query.isPending} onClick={() => setEditing("new")}>
              <Plus /> Add an address
            </Button>
          </>
        )
      }
    >
      {query.isPending ? (
        <div className="grid gap-3">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      ) : query.isError ? (
        <p role="alert" className="text-sm text-destructive">
          {query.error.message}
        </p>
      ) : editing ? (
        <AddressForm
          zones={zones}
          initial={editing === "new" ? { ...emptyAddress(recipient, phone), isDefault: list.length === 0 } : toValues(editing)}
          onCancel={() => setEditing(null)}
          onSaved={(saved) => {
            update(saved);
            setEditing(null);
          }}
          id={editing === "new" ? null : editing.id}
        />
      ) : list.length === 0 ? (
        <div className="grid justify-items-center gap-2 rounded-xl border border-dashed border-border px-6 py-10 text-center">
          <MapPin className="size-6 text-muted-foreground" aria-hidden />
          <p className="font-medium">No saved addresses yet</p>
          <p className="max-w-xs text-sm text-muted-foreground">Add one now, or save it when you check out.</p>
        </div>
      ) : (
        <ul className="grid gap-3">
          {list.map((a) => (
            <AddressCard
              key={a.id}
              address={a}
              busy={act.isPending}
              onEdit={() => setEditing(a)}
              onDefault={() => act.mutate(() => makeDefaultAddress(a.id))}
              onDelete={() => act.mutate(() => deleteAddress(a.id))}
            />
          ))}
        </ul>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          {error}
        </p>
      )}
    </Section>
  );
}

function AddressCard({
  address: a,
  busy,
  onEdit,
  onDefault,
  onDelete,
}: {
  address: Address;
  busy: boolean;
  onEdit: () => void;
  onDefault: () => void;
  onDelete: () => void;
}) {
  const [confirming, setConfirming] = useState(false);
  return (
    <li className="grid gap-3 rounded-xl border border-border p-4 sm:grid-cols-[1fr_auto] sm:items-start">
      <div className="grid gap-1">
        <p className="flex flex-wrap items-center gap-2 font-medium">
          {a.label}
          {a.isDefault && <Badge variant="neutral">Default</Badge>}
          {!a.zoneName && <Badge variant="danger">No longer delivered</Badge>}
        </p>
        <p className="text-sm">{addressLine(a)}</p>
        <p className="text-sm text-muted-foreground">
          {a.recipient} · <span className="tabular-nums">{a.phone}</span>
        </p>
      </div>
      <div className="flex flex-wrap gap-1 sm:justify-end">
        {confirming ? (
          <>
            <Button size="sm" variant="destructive" disabled={busy} onClick={onDelete}>
              Delete
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirming(false)}>
              Keep
            </Button>
          </>
        ) : (
          <>
            {!a.isDefault && (
              <Button size="sm" variant="ghost" disabled={busy} onClick={onDefault}>
                <Star /> Make default
              </Button>
            )}
            <Button size="icon-sm" variant="ghost" aria-label={`Edit ${a.label}`} onClick={onEdit}>
              <Pencil />
            </Button>
            <Button size="icon-sm" variant="ghost" aria-label={`Delete ${a.label}`} onClick={() => setConfirming(true)}>
              <Trash2 />
            </Button>
          </>
        )}
      </div>
    </li>
  );
}

function AddressForm({
  id,
  zones,
  initial,
  onCancel,
  onSaved,
}: {
  id: string | null;
  zones: Zone[];
  initial: AddressValues;
  onCancel: () => void;
  onSaved: (list: Address[]) => void;
}) {
  const form = useForm<AddressValues>({ resolver: zodResolver(addressSchema), defaultValues: initial });
  const { register, handleSubmit, formState, setError } = form;
  const e = formState.errors;
  const [message, setMessage] = useState<string | null>(null);

  const save = useMutation({
    mutationFn: (values: AddressValues) => saveAddress(id, values),
    onSuccess: (result) => {
      if (result.ok) return onSaved(result.data);
      setMessage(result.message);
      for (const [name, msg] of Object.entries(result.fieldErrors ?? {}))
        setError(name as keyof AddressValues, { message: msg });
    },
    onError: () => setMessage("Couldn't save. Check your connection and try again."),
  });

  return (
    <form noValidate className="grid gap-5" onSubmit={handleSubmit((v) => save.mutate(v))}>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Label" hint="Home, Office, Mum's…" error={e.label?.message}>
          <Input {...register("label")} maxLength={40} />
        </Field>
        <Field label="Delivery area" error={e.zoneId?.message}>
          <Select {...register("zoneId")}>
            <option value="" disabled>
              Choose…
            </option>
            {zones.map((z) => (
              <option key={z.id} value={z.id}>
                {z.name}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Recipient" error={e.recipient?.message}>
          <Input {...register("recipient")} autoComplete="name" />
        </Field>
        <Field label="Phone" hint="The courier calls this number." error={e.phone?.message}>
          <Input {...register("phone")} type="tel" inputMode="tel" autoComplete="tel" />
        </Field>
        <Field label="Street or neighbourhood" error={e.street?.message}>
          <Input {...register("street")} autoComplete="address-line1" />
        </Field>
        <Field label="Town" optional error={e.city?.message}>
          <Input {...register("city")} autoComplete="address-level2" />
        </Field>
        <Field label="Building" error={e.building?.message}>
          <Input {...register("building")} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Floor" optional error={e.floor?.message}>
            <Input {...register("floor")} />
          </Field>
          <Field label="Apartment" optional error={e.apartment?.message}>
            <Input {...register("apartment")} />
          </Field>
        </div>
      </div>
      <Field label="Directions" optional hint="Landmarks help: “Next to the pharmacy, blue gate.”" error={e.directions?.message}>
        <Textarea {...register("directions")} rows={2} maxLength={300} />
      </Field>
      <Field label="Google Maps link" optional hint="Share your location from Google Maps and paste it here." error={e.mapsUrl?.message}>
        <Input {...register("mapsUrl")} type="url" inputMode="url" placeholder="https://maps.app.goo.gl/…" />
      </Field>
      <label className="flex items-center gap-3 text-sm">
        <Checkbox {...register("isDefault")} /> Use as my default address
      </label>
      {message && (
        <p role="alert" className="text-sm text-destructive">
          {message}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button type="submit" loading={save.isPending}>
          {id ? "Save address" : "Add address"}
        </Button>
        <Button variant="ghost" onClick={onCancel}>
          Cancel
        </Button>
      </div>
    </form>
  );
}

function toValues(a: Address): AddressValues {
  return {
    label: a.label,
    recipient: a.recipient,
    phone: a.phone,
    zoneId: a.zoneId,
    city: a.city ?? "",
    street: a.street,
    building: a.building,
    floor: a.floor ?? "",
    apartment: a.apartment ?? "",
    directions: a.directions ?? "",
    mapsUrl: a.mapsUrl ?? "",
    isDefault: a.isDefault,
  };
}
