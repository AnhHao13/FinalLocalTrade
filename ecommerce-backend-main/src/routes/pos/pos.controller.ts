import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';

import { ActiveUser, CreatedMessage, OkMessage } from 'src/shared/http';

import {
  CheckoutPosTabRequestDto,
  CreatePosTabRequestDto,
  PosTabItemParamsDto,
  PosTabParamsDto,
  UpsertPosTabItemRequestDto,
} from './dto';
import { POS_SUCCESS } from './pos.constant';
import { PosService } from './pos.service';

@Controller('pos/tabs')
export class PosController {
  constructor(private readonly posService: PosService) {}

  @Get()
  getOpenTabs(@ActiveUser('userId') userId: number) {
    return this.posService.getOpenTabs(userId);
  }

  @Get(':tabId')
  getTabById(
    @ActiveUser('userId') userId: number,
    @Param() params: PosTabParamsDto,
  ) {
    return this.posService.getTabById(userId, params.tabId);
  }

  @Post()
  @CreatedMessage(POS_SUCCESS.TAB_CREATED)
  createTab(
    @ActiveUser('userId') userId: number,
    @Body() body: CreatePosTabRequestDto,
  ) {
    return this.posService.createTab(userId, body);
  }

  @Post(':tabId/items')
  @CreatedMessage(POS_SUCCESS.ITEM_UPSERTED)
  upsertItem(
    @ActiveUser('userId') userId: number,
    @Param() params: PosTabParamsDto,
    @Body() body: UpsertPosTabItemRequestDto,
  ) {
    return this.posService.upsertItem(userId, params.tabId, body);
  }

  @Delete(':tabId/items/:skuId')
  @OkMessage(POS_SUCCESS.ITEM_REMOVED)
  deleteItem(
    @ActiveUser('userId') userId: number,
    @Param() params: PosTabItemParamsDto,
  ) {
    return this.posService.deleteItem(userId, params.tabId, params.skuId);
  }

  @Post(':tabId/checkout')
  @CreatedMessage(POS_SUCCESS.CHECKED_OUT)
  checkoutTab(
    @ActiveUser('userId') userId: number,
    @Param() params: PosTabParamsDto,
    @Body() body: CheckoutPosTabRequestDto,
  ) {
    return this.posService.checkoutTab(userId, params.tabId, body);
  }
}
