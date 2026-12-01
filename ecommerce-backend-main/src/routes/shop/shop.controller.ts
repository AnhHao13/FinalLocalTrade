import { Body, Controller, Get, Patch, Post } from '@nestjs/common';
import { ZodSerializerDto } from 'nestjs-zod';

import { ActiveUser, CreatedMessage, OkMessage } from 'src/shared/http';

import { ShopService } from './shop.service';
import { SHOP_SUCCESS } from './shop.constants';
import {
  RegisterShopRequestDto,
  UpdateShopRequestDto,
  GetShopResponseDto,
} from './dto';

@Controller('shop')
export class ShopController {
  constructor(private readonly shopService: ShopService) {}

  /** Register a new shop (seller registration) */
  @Post('register')
  @ZodSerializerDto(GetShopResponseDto)
  @CreatedMessage(SHOP_SUCCESS.REGISTER_SUCCESS)
  registerShop(
    @Body() body: RegisterShopRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.shopService.registerShop({ data: body, userId });
  }

  /** Get the authenticated user's shop */
  @Get('me')
  @ZodSerializerDto(GetShopResponseDto)
  getMyShop(@ActiveUser('userId') userId: number) {
    return this.shopService.getMyShop(userId);
  }

  /** Update the authenticated user's shop */
  @Patch('me')
  @ZodSerializerDto(GetShopResponseDto)
  @OkMessage(SHOP_SUCCESS.UPDATE_SUCCESS)
  updateShop(
    @Body() body: UpdateShopRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.shopService.updateShop({ data: body, userId });
  }
}
