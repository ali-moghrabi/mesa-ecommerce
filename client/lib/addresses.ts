import { z } from "zod";

/** A saved delivery address, as GET /account/addresses returns it. */
export type Address = {
  id: string;
  label: string;
  recipient: string;
  phone: string;
  zoneId: string;
  zoneName: string | null;
  city?: string;
  street: string;
  building: string;
  floor?: string;
  apartment?: string;
  directions?: string;
  mapsUrl?: string;
  isDefault: boolean;
};

export type Zone = { id: string; name: string };

export const MAX_ADDRESSES = 10;

const MAPS_URL =
  /^https:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)(\/|\?|$)/i;

/** Mirrors server AddressDto (the API validates again). */
export const addressSchema = z.object({
  label: z.string().trim().max(40),
  recipient: z.string().trim().min(1, "Who receives the order?").max(80),
  phone: z
    .string()
    .trim()
    .min(1, "A phone number for the courier")
    .regex(/^\+?[\d\s().-]{6,20}$/, "Invalid phone number"),
  zoneId: z.string().min(1, "Pick a delivery area"),
  city: z.string().trim().max(80),
  street: z.string().trim().min(1, "Street or neighbourhood").max(120),
  building: z.string().trim().min(1, "Building name or number").max(80),
  floor: z.string().trim().max(20),
  apartment: z.string().trim().max(20),
  directions: z.string().trim().max(300),
  mapsUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || MAPS_URL.test(v), "Paste a Google Maps link"),
  isDefault: z.boolean(),
});

export type AddressValues = z.infer<typeof addressSchema>;

export const emptyAddress = (recipient = "", phone = ""): AddressValues => ({
  label: "Home",
  recipient,
  phone,
  zoneId: "",
  city: "",
  street: "",
  building: "",
  floor: "",
  apartment: "",
  directions: "",
  mapsUrl: "",
  isDefault: false,
});

/** "Building 12, Floor 3, Apt 5 · Armenia Street, Beirut" */
export function addressLine(a: Pick<Address, "building" | "floor" | "apartment" | "street" | "city" | "zoneName">) {
  const unit = [a.building, a.floor && `Floor ${a.floor}`, a.apartment && `Apt ${a.apartment}`].filter(Boolean).join(", ");
  const area = [a.street, a.city || a.zoneName].filter(Boolean).join(", ");
  return [unit, area].filter(Boolean).join(" · ");
}
