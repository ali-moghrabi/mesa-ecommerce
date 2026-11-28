import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsEmail,
  IsIn,
  IsISO8601,
  IsNumber,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { DATE_PATTERN, DAYS, MAX_LABEL, type Day } from 'lib/opening-hours';

const trim = Transform(({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value,
);
const lowerTrimEach = Transform(({ value }: { value: unknown }) =>
  Array.isArray(value)
    ? (value as unknown[]).map((v) =>
        typeof v === 'string' ? v.trim().toLowerCase() : v,
      )
    : value,
);

/** Every save sends back the `version` it loaded; a stale one → 409. */
class Versioned {
  @IsOptional()
  @IsISO8601()
  version?: string | null;
}

export class SaveExchangeRateDto extends Versioned {
  /** Secondary currency per 1 primary, e.g. 89500 (LBP per USD). */
  @IsNumber({ maxDecimalPlaces: 4 }, { message: 'Enter a number' })
  @Min(0.0001, { message: 'The rate must be greater than 0' })
  @Max(10_000_000, { message: 'That rate looks too high' })
  rate!: number;
}

export class HolidayDto {
  @Matches(DATE_PATTERN, { message: 'Pick a date' })
  date!: string;

  @trim
  @IsString()
  @MaxLength(MAX_LABEL)
  label!: string;
}

export class SaveCalendarDto extends Versioned {
  @IsArray()
  @ArrayUnique()
  @IsIn(DAYS, { each: true })
  workingDays!: Day[];

  @IsArray()
  @ArrayMaxSize(100, { message: 'At most 100 holidays' })
  @ValidateNested({ each: true })
  @Type(() => HolidayDto)
  holidays!: HolidayDto[];
}

export class SaveNotificationsDto extends Versioned {
  @lowerTrimEach
  @IsArray()
  @ArrayMaxSize(10, { message: 'At most 10 addresses' })
  @ArrayUnique()
  @IsEmail({}, { each: true, message: 'Enter valid email addresses' })
  orderEmailRecipients!: string[];

  @lowerTrimEach
  @IsArray()
  @ArrayMaxSize(10, { message: 'At most 10 addresses' })
  @ArrayUnique()
  @IsEmail({}, { each: true, message: 'Enter valid email addresses' })
  lowStockRecipients!: string[];

  @IsBoolean()
  whatsappAlerts!: boolean;
}
