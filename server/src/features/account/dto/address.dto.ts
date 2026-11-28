import { Transform } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

const trim = Transform(({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value,
);
/** Empty strings from forms mean "not set". */
const optional = Transform(({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() || undefined : value,
);

/** Google Maps share links only (they are shown to the courier, so no arbitrary URLs). */
export const MAPS_URL =
  /^https:\/\/((www\.)?google\.[a-z.]+\/maps|maps\.google\.[a-z.]+|maps\.app\.goo\.gl|goo\.gl\/maps)(\/|\?|$)/i;

export class AddressDto {
  @optional
  @IsOptional()
  @IsString()
  @MaxLength(40)
  label?: string;

  @trim
  @IsString()
  @IsNotEmpty({ message: 'Who receives the order?' })
  @MaxLength(80)
  recipient!: string;

  @trim
  @IsString()
  @IsNotEmpty({ message: 'A phone number for the courier' })
  @Matches(/^\+?[\d\s().-]{6,20}$/, { message: 'Invalid phone number' })
  phone!: string;

  @IsString()
  @Matches(/^[a-z0-9]+(-[a-z0-9]+)*$/, { message: 'Pick a delivery area' })
  zoneId!: string;

  @optional
  @IsOptional()
  @IsString()
  @MaxLength(80)
  city?: string;

  @trim
  @IsString()
  @IsNotEmpty({ message: 'Street or neighbourhood' })
  @MaxLength(120)
  street!: string;

  @trim
  @IsString()
  @IsNotEmpty({ message: 'Building name or number' })
  @MaxLength(80)
  building!: string;

  @optional
  @IsOptional()
  @IsString()
  @MaxLength(20)
  floor?: string;

  @optional
  @IsOptional()
  @IsString()
  @MaxLength(20)
  apartment?: string;

  @optional
  @IsOptional()
  @IsString()
  @MaxLength(300)
  directions?: string;

  @optional
  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Matches(MAPS_URL, { message: 'Paste a Google Maps link' })
  mapsUrl?: string;

  @IsOptional()
  @IsBoolean()
  isDefault?: boolean;
}
