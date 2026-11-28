"use server";

import { requireUser } from "@/lib/auth/get-user";
import { adminFetch, type ApiResult } from "@/admin/lib/api";
import { addressSchema, type Address } from "@/lib/addresses";

/** Address book actions. The API scopes everything to the signed-in user. */

const invalid = (fieldErrors: Record<string, string>): ApiResult<never> => ({
  ok: false,
  status: 400,
  message: "Please fix the highlighted fields",
  fieldErrors,
});

const idOk = (id: string) => /^[a-f0-9]{24}$/i.test(id);

function parse(values: unknown) {
  const parsed = addressSchema.safeParse(values);
  if (!parsed.success)
    return { error: invalid(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message]).reverse())) };
  return { data: parsed.data };
}

export async function listAddresses(): Promise<ApiResult<Address[]>> {
  await requireUser();
  return adminFetch<Address[]>("/account/addresses");
}

export async function saveAddress(id: string | null, values: unknown): Promise<ApiResult<Address[]>> {
  await requireUser();
  const { data, error } = parse(values);
  if (error) return error;
  if (id && !idOk(id)) return { ok: false, status: 404, message: "Address not found" };
  return adminFetch<Address[]>(id ? `/account/addresses/${id}` : "/account/addresses", {
    method: id ? "PATCH" : "POST",
    body: data,
  });
}

export async function deleteAddress(id: string): Promise<ApiResult<Address[]>> {
  await requireUser();
  if (!idOk(id)) return { ok: false, status: 404, message: "Address not found" };
  return adminFetch<Address[]>(`/account/addresses/${id}`, { method: "DELETE" });
}

export async function makeDefaultAddress(id: string): Promise<ApiResult<Address[]>> {
  await requireUser();
  if (!idOk(id)) return { ok: false, status: 404, message: "Address not found" };
  return adminFetch<Address[]>(`/account/addresses/${id}/default`, { method: "POST" });
}
