import { Prop, raw, Schema, SchemaFactory } from '@nestjs/mongoose';
import { HydratedDocument, Schema as MongooseSchema } from 'mongoose';

export type AuditLogDocument = HydratedDocument<AuditLog>;

/**
 * Append-only record of sensitive admin actions (SPEC §18): money actions (refunds,
 * paid-order edits, mark transfer paid), the exchange rate, roles. Never updated or deleted by the app.
 */
@Schema({
  collection: 'audit_log',
  timestamps: { createdAt: 'at', updatedAt: false },
})
export class AuditLog {
  /** e.g. "settings.exchangeRate", "order.refund", "team.role" */
  @Prop({ type: String, required: true, maxlength: 80 })
  action!: string;

  /** e.g. "settings", "order", "user" */
  @Prop({ type: String, required: true, maxlength: 40 })
  entity!: string;

  @Prop({ type: String, maxlength: 64 })
  entityId?: string;

  @Prop(
    raw({
      id: { type: String, required: true },
      name: { type: String },
      role: { type: String },
    }),
  )
  actor!: { id: string; name?: string; role?: string };

  @Prop({ type: String, maxlength: 64 })
  ip?: string;

  @Prop({ type: MongooseSchema.Types.Mixed })
  before?: unknown;

  @Prop({ type: MongooseSchema.Types.Mixed })
  after?: unknown;

  at!: Date;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
AuditLogSchema.index({ at: -1 });
AuditLogSchema.index({ entity: 1, entityId: 1, at: -1 });
