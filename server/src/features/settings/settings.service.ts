import { ConflictException, Inject, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import type { Model } from 'mongoose';
import type { CurrentActor } from 'decorators/current-user.decorator';
import { formError, isDuplicateKey } from 'lib/form-errors';
import {
  DAYS,
  hoursIssues,
  sortShifts,
  type Day,
  type OpeningHours,
} from 'lib/opening-hours';
import { SITE_CONFIG } from 'src/config/site-config';
import type { ServerSiteConfig } from 'src/config/site-config.schema';
import {
  Settings,
  SETTINGS_ID,
  type Actor,
  type Holiday,
  type RateChange,
  type SettingsDocument,
} from 'src/schemas/settings.schema';
import { AuditService } from '../audit/audit.service';
import type { OpeningHoursDto } from './dto/opening-hours.dto';
import type {
  SaveCalendarDto,
  SaveExchangeRateDto,
  SaveNotificationsDto,
} from './dto/settings.dto';

type Section = 'exchangeRate' | 'pickupHours' | 'calendar' | 'notifications';

type Meta = {
  version: string | null;
  updatedAt: Date | null;
  updatedBy: Actor | null;
};

export type ExchangeRateView = Meta & {
  code: string;
  rate: number;
  roundTo: number;
  /** true until an admin saves a rate: the value comes from config.json initialRate. */
  isDefault: boolean;
  history: RateChange[];
};
export type PickupHoursView = Meta & { hours: OpeningHours | null };
export type CalendarView = Meta & { workingDays: Day[]; holidays: Holiday[] };
export type NotificationsView = Meta & {
  orderEmailRecipients: string[];
  lowStockRecipients: string[];
  whatsappAlerts: boolean;
};

/** Monday to Saturday: the usual Lebanese retail week. */
const DEFAULT_WORKING_DAYS: Day[] = DAYS.filter((d) => d !== 'sunday');
const RATE_HISTORY = 100;

@Injectable()
export class SettingsService {
  constructor(
    @InjectModel(Settings.name)
    private readonly settingsModel: Model<SettingsDocument>,
    @Inject(SITE_CONFIG) private readonly site: ServerSiteConfig,
    private readonly audit: AuditService,
  ) {}

  private row() {
    return this.settingsModel.findById(SETTINGS_ID).lean();
  }

  private meta(row: Settings | null, section: Section): Meta {
    const at = row?.[`${section}UpdatedAt`];
    return {
      version: at?.toISOString() ?? null,
      updatedAt: at ?? null,
      updatedBy: row?.[`${section}UpdatedBy`] ?? null,
    };
  }

  /**
   * Saves one section if nobody saved it since `version` (optimistic concurrency).
   * The upsert + unique _id turns a lost race into a duplicate-key error → 409.
   */
  private async save(
    section: Section,
    version: string | null | undefined,
    actor: CurrentActor,
    update: { $set: Record<string, unknown>; $push?: Record<string, unknown> },
  ): Promise<Settings> {
    const field = `${section}UpdatedAt`;
    const unchanged = version
      ? { [field]: new Date(version) }
      : { [field]: { $exists: false } };
    try {
      const row = await this.settingsModel
        .findOneAndUpdate(
          { _id: SETTINGS_ID, ...unchanged },
          {
            ...update,
            $set: {
              ...update.$set,
              [field]: new Date(),
              [`${section}UpdatedBy`]: { id: actor.id, name: actor.name },
            },
          },
          { returnDocument: 'after', upsert: true },
        )
        .lean();
      return row;
    } catch (error) {
      if (isDuplicateKey(error)) throw changedMeanwhile();
      throw error;
    }
  }

  // ── Exchange rate ──

  /** Public: what the storefront uses to show the LBP line. null when the shop shows one currency. */
  async publicExchangeRate(): Promise<{
    code: string;
    rate: number;
    roundTo: number;
  } | null> {
    const secondary = this.site.currency.secondary;
    if (!secondary?.enabled) return null;
    const row = await this.settingsModel
      .findById(SETTINGS_ID, { exchangeRate: 1 })
      .lean();
    return {
      code: secondary.code,
      rate: row?.exchangeRate ?? secondary.initialRate,
      roundTo: secondary.roundTo,
    };
  }

  async exchangeRate(): Promise<ExchangeRateView | null> {
    const secondary = this.site.currency.secondary;
    if (!secondary?.enabled) return null;
    const row = await this.row();
    return this.exchangeRateView(row);
  }

  private exchangeRateView(row: Settings | null): ExchangeRateView | null {
    const secondary = this.site.currency.secondary;
    if (!secondary?.enabled) return null;
    return {
      code: secondary.code,
      rate: row?.exchangeRate ?? secondary.initialRate,
      roundTo: secondary.roundTo,
      isDefault: row?.exchangeRate === undefined,
      history: [...(row?.exchangeRateHistory ?? [])].reverse(),
      ...this.meta(row, 'exchangeRate'),
    };
  }

  async saveExchangeRate(
    dto: SaveExchangeRateDto,
    actor: CurrentActor,
    ip?: string,
  ): Promise<ExchangeRateView> {
    const secondary = this.site.currency.secondary;
    if (!secondary?.enabled)
      throw formError(
        { rate: 'This shop shows a single currency' },
        'There is no secondary currency to set a rate for',
      );
    const before = await this.publicExchangeRate();
    const row = await this.save('exchangeRate', dto.version, actor, {
      $set: { exchangeRate: dto.rate },
      $push: {
        exchangeRateHistory: {
          $each: [
            {
              rate: dto.rate,
              at: new Date(),
              by: { id: actor.id, name: actor.name },
            },
          ],
          $slice: -RATE_HISTORY,
        },
      },
    });
    // Money-relevant: COD totals are converted at this rate (SPEC §3, §18).
    await this.audit.record({
      action: 'settings.exchangeRate',
      entity: 'settings',
      entityId: SETTINGS_ID,
      actor,
      ip,
      before: { rate: before?.rate },
      after: { rate: dto.rate },
    });
    return this.exchangeRateView(row)!;
  }

  // ── Pickup hours ──

  async publicPickupHours(): Promise<{ hours: OpeningHours | null }> {
    const row = await this.settingsModel
      .findById(SETTINGS_ID, { pickupHours: 1 })
      .lean();
    return { hours: row?.pickupHours ?? null };
  }

  async pickupHours(): Promise<PickupHoursView> {
    const row = await this.row();
    return {
      hours: row?.pickupHours ?? null,
      ...this.meta(row, 'pickupHours'),
    };
  }

  async savePickupHours(
    dto: OpeningHoursDto,
    version: string | null | undefined,
    actor: CurrentActor,
  ): Promise<PickupHoursView> {
    const hours = normalizeHours(dto);
    const issues = hoursIssues(hours);
    if (Object.keys(issues).length) throw formError(issues);
    const row = await this.save('pickupHours', version, actor, {
      $set: { pickupHours: hours },
    });
    return {
      hours: row.pickupHours ?? hours,
      ...this.meta(row, 'pickupHours'),
    };
  }

  // ── Working days & holidays ──

  async calendar(): Promise<CalendarView> {
    const row = await this.row();
    return this.calendarView(row);
  }

  private calendarView(row: Settings | null): CalendarView {
    return {
      workingDays: row?.workingDays ?? DEFAULT_WORKING_DAYS,
      holidays: row?.holidays ?? [],
      ...this.meta(row, 'calendar'),
    };
  }

  async saveCalendar(
    dto: SaveCalendarDto,
    actor: CurrentActor,
  ): Promise<CalendarView> {
    if (dto.workingDays.length === 0)
      throw formError({ workingDays: 'Pick at least one working day' });
    const dates = new Set<string>();
    const errors: Record<string, string> = {};
    dto.holidays.forEach((h, i) => {
      if (dates.has(h.date))
        errors[`holidays.${i}.date`] = 'This date is already listed';
      dates.add(h.date);
    });
    if (Object.keys(errors).length) throw formError(errors);

    const row = await this.save('calendar', dto.version, actor, {
      $set: {
        workingDays: DAYS.filter((d) => dto.workingDays.includes(d)),
        holidays: dto.holidays
          .map((h) => ({ date: h.date, label: h.label }))
          .sort((a, b) => a.date.localeCompare(b.date)),
      },
    });
    return this.calendarView(row);
  }

  // ── Notifications ──

  async notifications(): Promise<NotificationsView> {
    const row = await this.row();
    return this.notificationsView(row);
  }

  private notificationsView(row: Settings | null): NotificationsView {
    return {
      orderEmailRecipients: row?.orderEmailRecipients ?? [],
      lowStockRecipients: row?.lowStockRecipients ?? [],
      whatsappAlerts: row?.whatsappAlerts ?? true,
      ...this.meta(row, 'notifications'),
    };
  }

  async saveNotifications(
    dto: SaveNotificationsDto,
    actor: CurrentActor,
  ): Promise<NotificationsView> {
    const row = await this.save('notifications', dto.version, actor, {
      $set: {
        orderEmailRecipients: dto.orderEmailRecipients,
        lowStockRecipients: dto.lowStockRecipients,
        whatsappAlerts: dto.whatsappAlerts,
      },
    });
    return this.notificationsView(row);
  }
}

function normalizeHours(dto: OpeningHoursDto): OpeningHours {
  return {
    timezone: dto.timezone,
    weekly: DAYS.map((day, i) => {
      const found =
        dto.weekly[i]?.day === day
          ? dto.weekly[i]
          : dto.weekly.find((w) => w.day === day);
      return {
        day,
        shifts: sortShifts(
          (found?.shifts ?? []).map(({ open, close }) => ({ open, close })),
        ),
      };
    }),
    exceptions: dto.exceptions
      .map((e) => ({
        date: e.date,
        label: e.label.trim(),
        shifts: sortShifts(
          e.shifts.map(({ open, close }) => ({ open, close })),
        ),
      }))
      .sort((a, b) => a.date.localeCompare(b.date)),
  };
}

const changedMeanwhile = () =>
  new ConflictException(
    'Someone else changed these settings while you were editing. Reload to see their version.',
  );
