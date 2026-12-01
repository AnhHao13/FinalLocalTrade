import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';

import { ActiveUser, CreatedMessage, OkMessage } from 'src/shared/http';
import { Filter, Filters, PaginationWithSortDto } from 'src/shared/http';

import {
  CancelOrderRequestDto,
  CreateOrderRequestDto,
  OrderParamsDto,
} from './dto';
import { ORDER_SUCCESS } from './order.constant';
import { OrderService } from './order.service';

@Controller('orders')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Get()
  getOrders(
    @ActiveUser('userId') userId: number,
    @Query() query: PaginationWithSortDto,
    @Filters() filters: Filter[],
  ) {
    return this.orderService.getOrders({ userId, query, filters });
  }

  @Get(':orderId')
  getOrderById(
    @ActiveUser('userId') userId: number,
    @Param() params: OrderParamsDto,
  ) {
    return this.orderService.getOrderById(userId, params.orderId);
  }

  @Post()
  @CreatedMessage(ORDER_SUCCESS.CREATED)
  createOrder(
    @ActiveUser('userId') userId: number,
    @Body() body: CreateOrderRequestDto,
  ) {
    return this.orderService.createOrder(userId, body);
  }

  @Patch(':orderId/cancel')
  @OkMessage(ORDER_SUCCESS.CANCELLED)
  cancelOrder(
    @ActiveUser('userId') userId: number,
    @Param() params: OrderParamsDto,
    @Body() body: CancelOrderRequestDto,
  ) {
    return this.orderService.cancelOrder(userId, params.orderId, body);
  }
}
