import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
} from '@nestjs/common';

import { ActiveUser, CreatedMessage, OkMessage } from 'src/shared/http';

import { CART_SUCCESS } from './cart.constant';
import {
  AddCartItemRequestDto,
  CartItemParamsDto,
  UpdateCartItemRequestDto,
} from './dto';
import { CartService } from './cart.service';

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Get()
  getCart(@ActiveUser('userId') userId: number) {
    return this.cartService.getCart(userId);
  }

  @Post('items')
  @CreatedMessage(CART_SUCCESS.ITEM_ADDED)
  addItem(
    @ActiveUser('userId') userId: number,
    @Body() body: AddCartItemRequestDto,
  ) {
    return this.cartService.addItem(userId, body);
  }

  @Patch('items/:cartItemId')
  @OkMessage(CART_SUCCESS.ITEM_UPDATED)
  updateItem(
    @ActiveUser('userId') userId: number,
    @Param() params: CartItemParamsDto,
    @Body() body: UpdateCartItemRequestDto,
  ) {
    return this.cartService.updateItem(userId, params.cartItemId, body);
  }

  @Delete('items/:cartItemId')
  @OkMessage(CART_SUCCESS.ITEM_REMOVED)
  async deleteItem(
    @ActiveUser('userId') userId: number,
    @Param() params: CartItemParamsDto,
  ) {
    await this.cartService.deleteItem(userId, params.cartItemId);
  }
}
