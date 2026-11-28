import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Types } from 'mongoose';

export const MAX_ADDRESSES = 10;

/**
 * A saved delivery address (SPEC §14), embedded in the user. Lebanon has no postal codes:
 * the delivery zone (config shipping.delivery.zones) decides fee and ETA.
 */
@Schema({ _id: true, timestamps: true })
export class Address {
  _id!: Types.ObjectId;

  /** "Home", "Office"… */
  @Prop({ type: String, trim: true, maxlength: 40, default: 'Home' })
  label!: string;

  @Prop({ type: String, required: true, trim: true, maxlength: 80 })
  recipient!: string;

  /** E.164 (+9617…). */
  @Prop({ type: String, required: true, match: /^\+\d{8,15}$/ })
  phone!: string;

  @Prop({ type: String, required: true, match: /^[a-z0-9]+(-[a-z0-9]+)*$/ })
  zoneId!: string;

  @Prop({ type: String, trim: true, maxlength: 80 })
  city?: string;

  @Prop({ type: String, required: true, trim: true, maxlength: 120 })
  street!: string;

  @Prop({ type: String, required: true, trim: true, maxlength: 80 })
  building!: string;

  @Prop({ type: String, trim: true, maxlength: 20 })
  floor?: string;

  @Prop({ type: String, trim: true, maxlength: 20 })
  apartment?: string;

  @Prop({ type: String, trim: true, maxlength: 300 })
  directions?: string;

  @Prop({ type: String, trim: true, maxlength: 500 })
  mapsUrl?: string;

  @Prop({ type: Boolean, default: false })
  isDefault!: boolean;
}

export const AddressSchema = SchemaFactory.createForClass(Address);
