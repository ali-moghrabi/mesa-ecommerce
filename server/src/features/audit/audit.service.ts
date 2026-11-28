import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { ClientSession, Model } from 'mongoose';
import type { CurrentActor } from 'decorators/current-user.decorator';
import { AuditLog, type AuditLogDocument } from 'src/schemas/audit-log.schema';

export type AuditEntry = {
  action: string;
  entity: string;
  entityId?: string;
  actor: CurrentActor;
  ip?: string;
  before?: unknown;
  after?: unknown;
};

/**
 * Records sensitive admin actions. Pass the transaction session when the change itself
 * runs in one, so the log and the change commit (or roll back) together.
 */
@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(
    @InjectModel(AuditLog.name)
    private readonly auditModel: Model<AuditLogDocument>,
  ) {}

  async record(entry: AuditEntry, session?: ClientSession): Promise<void> {
    const { actor, ...rest } = entry;
    await this.auditModel.create(
      [
        {
          ...rest,
          actor: { id: actor.id, name: actor.name, role: actor.role },
        },
      ],
      { session },
    );
    this.logger.log(
      `${entry.action} on ${entry.entity}${entry.entityId ? `:${entry.entityId}` : ''} by ${actor.id}`,
    );
  }

  /** Newest first, for the admin (settings history, order timeline). */
  list(
    filter: { entity?: string; entityId?: string; action?: string },
    limit = 50,
  ) {
    const query: Record<string, string> = {};
    if (filter.entity) query.entity = filter.entity;
    if (filter.entityId) query.entityId = filter.entityId;
    if (filter.action) query.action = filter.action;
    return this.auditModel
      .find(query)
      .sort({ at: -1 })
      .limit(Math.min(Math.max(limit, 1), 200))
      .lean();
  }
}
