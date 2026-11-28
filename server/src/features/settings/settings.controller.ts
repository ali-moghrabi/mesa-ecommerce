import { Body, Controller, Get, Patch, Req } from '@nestjs/common';
import type { Request } from 'express';
import { Authorize } from 'decorators/permission.decorator';
import {
  CurrentUser,
  type CurrentActor,
} from 'decorators/current-user.decorator';
import { clientIp } from 'lib/security/client-ip';
import { SaveOpeningHoursDto } from './dto/opening-hours.dto';
import {
  SaveCalendarDto,
  SaveExchangeRateDto,
  SaveNotificationsDto,
} from './dto/settings.dto';
import { SettingsService } from './settings.service';

/** Public: what the storefront needs. No sign-in. */
@Controller('settings')
export class SettingsController {
  constructor(private readonly settings: SettingsService) {}

  /** GET /api/v1/settings/exchange-rate → { code, rate, roundTo } | null (single-currency shop) */
  @Get('exchange-rate')
  exchangeRate() {
    return this.settings.publicExchangeRate();
  }

  /** GET /api/v1/settings/pickup-hours → { hours } (null = not set yet) */
  @Get('pickup-hours')
  pickupHours() {
    return this.settings.publicPickupHours();
  }
}

/**
 * Admin settings page. settings:manage (admins). Every PATCH takes the `version` from the
 * GET it edits; 409 when someone saved in between, 400 { errors } for field problems.
 */
@Controller('admin/settings')
@Authorize('settings:manage')
export class AdminSettingsController {
  constructor(private readonly settings: SettingsService) {}

  @Get('exchange-rate')
  exchangeRate() {
    return this.settings.exchangeRate();
  }

  /** Audited (money-relevant). */
  @Patch('exchange-rate')
  saveExchangeRate(
    @Body() dto: SaveExchangeRateDto,
    @CurrentUser() actor: CurrentActor,
    @Req() req: Request,
  ) {
    return this.settings.saveExchangeRate(dto, actor, clientIp(req));
  }

  @Get('pickup-hours')
  pickupHours() {
    return this.settings.pickupHours();
  }

  @Patch('pickup-hours')
  savePickupHours(
    @Body() dto: SaveOpeningHoursDto,
    @CurrentUser() actor: CurrentActor,
  ) {
    return this.settings.savePickupHours(dto.hours, dto.version, actor);
  }

  @Get('calendar')
  calendar() {
    return this.settings.calendar();
  }

  @Patch('calendar')
  saveCalendar(
    @Body() dto: SaveCalendarDto,
    @CurrentUser() actor: CurrentActor,
  ) {
    return this.settings.saveCalendar(dto, actor);
  }

  @Get('notifications')
  notifications() {
    return this.settings.notifications();
  }

  @Patch('notifications')
  saveNotifications(
    @Body() dto: SaveNotificationsDto,
    @CurrentUser() actor: CurrentActor,
  ) {
    return this.settings.saveNotifications(dto, actor);
  }
}
