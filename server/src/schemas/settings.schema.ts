import { Prop, raw, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';
import type { Day, OpeningHours } from 'lib/opening-hours';

export type SettingsDocument = HydratedDocument<Settings>;

/** One settings document per shop database. */
export const SETTINGS_ID = 'shop';

export type Actor = { id: string; name: string };
export type RateChange = { rate: number; at: Date; by: Actor };
export type Holiday = { date: string; label: string };

const actor = raw({ id: { type: String }, name: { type: String } });

/**
 * Shop settings editable in the admin (SPEC §12.7). Each section has its own
 * `<section>UpdatedAt`, used as an optimistic-concurrency version.
 */
@Schema({ collection: 'settings', timestamps: true })
export class Settings {
  @Prop({ type: String })
  _id!: string;

  // ── Exchange rate (secondary currency per 1 primary, e.g. 89,500 LBP per USD) ──
  @Prop({ type: Number, min: 0 })
  exchangeRate?: number;

  /** Last 100 changes, newest last. */
  @Prop({ type: [{ rate: Number, at: Date, by: actor }], default: undefined })
  exchangeRateHistory?: RateChange[];

  @Prop({ type: Date })
  exchangeRateUpdatedAt?: Date;

  @Prop(actor)
  exchangeRateUpdatedBy?: Actor;

  // ── Store pickup hours (mesa-template opening-hours format) ──
  @Prop({ type: MongooseSchema.Types.Mixed })
  pickupHours?: OpeningHours;

  @Prop({ type: Date })
  pickupHoursUpdatedAt?: Date;

  @Prop(actor)
  pickupHoursUpdatedBy?: Actor;

  // ── Working days and holidays (made-to-order lead times, SPEC §7.2) ──
  @Prop({ type: [String], default: undefined })
  workingDays?: Day[];

  @Prop({ type: [{ date: String, label: String }], default: undefined })
  holidays?: Holiday[];

  @Prop({ type: Date })
  calendarUpdatedAt?: Date;

  @Prop(actor)
  calendarUpdatedBy?: Actor;

  // ── Who gets notified ──
  @Prop({ type: [String], default: undefined })
  orderEmailRecipients?: string[];

  @Prop({ type: [String], default: undefined })
  lowStockRecipients?: string[];

  @Prop({ type: Boolean })
  whatsappAlerts?: boolean;

  @Prop({ type: Date })
  notificationsUpdatedAt?: Date;

  @Prop(actor)
  notificationsUpdatedBy?: Actor;
}

export const SettingsSchema = SchemaFactory.createForClass(Settings);
