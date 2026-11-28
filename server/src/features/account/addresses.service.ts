import {
  ConflictException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectModel } from '@nestjs/mongoose';
import { isValidObjectId, Types, type Model } from 'mongoose';
import { formError } from 'lib/form-errors';
import { normalizePhone } from 'lib/phone';
import type { Env } from 'src/config/env';
import { SITE_CONFIG } from 'src/config/site-config';
import type { ServerSiteConfig } from 'src/config/site-config.schema';
import { MAX_ADDRESSES, type Address } from 'src/schemas/address.schema';
import { User, type UserDocument } from 'src/schemas/user.schema';
import type { AddressDto } from './dto/address.dto';

export type AddressView = {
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

/** The signed-in shopper's address book (SPEC §14): at most 10, exactly one default. */
@Injectable()
export class AddressesService {
  constructor(
    @InjectModel(User.name) private readonly userModel: Model<UserDocument>,
    @Inject(SITE_CONFIG) private readonly site: ServerSiteConfig,
    private readonly config: ConfigService<Env, true>,
  ) {}

  async list(userId: string): Promise<AddressView[]> {
    const user = await this.userModel
      .findOne({ _id: userId, isActive: { $ne: false } }, { addresses: 1 })
      .select('+addresses')
      .lean<{ addresses?: Address[] }>();
    if (!user) throw new NotFoundException('Account not found');
    return (user.addresses ?? [])
      .map((a) => this.view(a))
      .sort((a, b) => Number(b.isDefault) - Number(a.isDefault));
  }

  async create(userId: string, dto: AddressDto): Promise<AddressView[]> {
    const fields = this.clean(dto);
    const id = new Types.ObjectId();
    // The cap is part of the filter, so two parallel adds can't make it 11.
    const updated = await this.userModel.updateOne(
      {
        _id: userId,
        isActive: { $ne: false },
        [`addresses.${MAX_ADDRESSES - 1}`]: { $exists: false },
      },
      { $push: { addresses: { ...fields, _id: id, isDefault: false } } },
    );
    if (updated.matchedCount === 0) {
      const count = await this.count(userId);
      if (count === null) throw new NotFoundException('Account not found');
      throw new ConflictException(
        `You can save up to ${MAX_ADDRESSES} addresses. Delete one to add another.`,
      );
    }
    // First address, or asked to be the default.
    if (dto.isDefault || (await this.count(userId)) === 1)
      await this.makeDefault(userId, id.toString());
    return this.list(userId);
  }

  async update(
    userId: string,
    addressId: string,
    dto: AddressDto,
  ): Promise<AddressView[]> {
    const fields = this.clean(dto);
    const set = Object.fromEntries(
      Object.entries(fields).map(([k, v]) => [`addresses.$.${k}`, v]),
    );
    const unset = Object.fromEntries(
      OPTIONAL.filter((k) => fields[k] === undefined).map((k) => [
        `addresses.$.${k}`,
        1,
      ]),
    );
    const updated = await this.userModel.updateOne(
      { _id: userId, 'addresses._id': this.oid(addressId) },
      { $set: set, ...(Object.keys(unset).length && { $unset: unset }) },
    );
    if (updated.matchedCount === 0) throw notFound();
    if (dto.isDefault) await this.makeDefault(userId, addressId);
    return this.list(userId);
  }

  async remove(userId: string, addressId: string): Promise<AddressView[]> {
    const before = await this.userModel
      .findOneAndUpdate(
        { _id: userId, 'addresses._id': this.oid(addressId) },
        { $pull: { addresses: { _id: this.oid(addressId) } } },
        { projection: { addresses: 1 } },
      )
      .select('+addresses')
      .lean<{ addresses?: Address[] }>();
    if (!before) throw notFound();
    const removed = before.addresses?.find((a) => a._id.equals(addressId));
    // Keep exactly one default: promote the next one.
    if (removed?.isDefault) {
      const next = before.addresses?.find((a) => !a._id.equals(addressId));
      if (next) await this.makeDefault(userId, next._id.toString());
    }
    return this.list(userId);
  }

  async setDefault(userId: string, addressId: string): Promise<AddressView[]> {
    await this.makeDefault(userId, addressId);
    return this.list(userId);
  }

  /** One update: the chosen address on, every other off. */
  private async makeDefault(userId: string, addressId: string) {
    const id = this.oid(addressId);
    const updated = await this.userModel.updateOne(
      { _id: userId, 'addresses._id': id },
      {
        $set: {
          'addresses.$[chosen].isDefault': true,
          'addresses.$[other].isDefault': false,
        },
      },
      { arrayFilters: [{ 'chosen._id': id }, { 'other._id': { $ne: id } }] },
    );
    if (updated.matchedCount === 0) throw notFound();
  }

  private async count(userId: string): Promise<number | null> {
    const user = await this.userModel
      .findById(userId, { addresses: 1 })
      .select('+addresses')
      .lean<{ addresses?: Address[] }>();
    return user ? (user.addresses?.length ?? 0) : null;
  }

  /** Validates the zone against the shop config and normalizes the phone. */
  private clean(dto: AddressDto) {
    const zones = this.site.shipping.delivery?.zones ?? [];
    if (zones.length === 0)
      throw formError(
        { zoneId: 'This shop only offers pickup' },
        'This shop doesn’t deliver, so there are no addresses to save',
      );
    if (!zones.some((z) => z.id === dto.zoneId && z.isActive))
      throw formError({ zoneId: 'We don’t deliver to this area' });
    const phone = normalizePhone(
      dto.phone,
      this.config.get('PHONE_COUNTRY_CODE', { infer: true }) ?? '961',
    );
    if (!/^\+\d{8,15}$/.test(phone))
      throw formError({ phone: 'Enter a full phone number' });

    return {
      label: dto.label || 'Home',
      recipient: dto.recipient,
      phone,
      zoneId: dto.zoneId,
      city: dto.city,
      street: dto.street,
      building: dto.building,
      floor: dto.floor,
      apartment: dto.apartment,
      directions: dto.directions,
      mapsUrl: dto.mapsUrl,
    } as Record<string, string | undefined>;
  }

  private oid(id: string) {
    if (!isValidObjectId(id)) throw notFound();
    return new Types.ObjectId(id);
  }

  private view(a: Address): AddressView {
    const zone = this.site.shipping.delivery?.zones.find(
      (z) => z.id === a.zoneId,
    );
    return {
      id: a._id.toString(),
      label: a.label,
      recipient: a.recipient,
      phone: a.phone,
      zoneId: a.zoneId,
      zoneName: zone?.name ?? null,
      city: a.city,
      street: a.street,
      building: a.building,
      floor: a.floor,
      apartment: a.apartment,
      directions: a.directions,
      mapsUrl: a.mapsUrl,
      isDefault: a.isDefault,
    };
  }
}

const OPTIONAL = [
  'city',
  'floor',
  'apartment',
  'directions',
  'mapsUrl',
] as const;

const notFound = () => new NotFoundException('Address not found');
