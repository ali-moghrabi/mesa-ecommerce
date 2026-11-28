import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { Authorize } from 'decorators/permission.decorator';
import {
  CurrentUser,
  type CurrentActor,
} from 'decorators/current-user.decorator';
import { AddressDto } from './dto/address.dto';
import { AddressesService } from './addresses.service';

/**
 * /api/v1/account/addresses: the signed-in shopper's own address book.
 * Every route is scoped to the caller's user id (no address ids from other users can match).
 * Each write answers with the whole list (default first).
 */
@Controller('account/addresses')
@Authorize()
export class AddressesController {
  constructor(private readonly addresses: AddressesService) {}

  @Get()
  list(@CurrentUser() me: CurrentActor) {
    return this.addresses.list(me.id);
  }

  @Post()
  @Throttle({ default: { limit: 20, ttl: 60_000 } })
  create(@CurrentUser() me: CurrentActor, @Body() dto: AddressDto) {
    return this.addresses.create(me.id, dto);
  }

  @Patch(':id')
  @Throttle({ default: { limit: 30, ttl: 60_000 } })
  update(
    @CurrentUser() me: CurrentActor,
    @Param('id') id: string,
    @Body() dto: AddressDto,
  ) {
    return this.addresses.update(me.id, id, dto);
  }

  @Delete(':id')
  remove(@CurrentUser() me: CurrentActor, @Param('id') id: string) {
    return this.addresses.remove(me.id, id);
  }

  @Post(':id/default')
  @HttpCode(HttpStatus.OK)
  setDefault(@CurrentUser() me: CurrentActor, @Param('id') id: string) {
    return this.addresses.setDefault(me.id, id);
  }
}
