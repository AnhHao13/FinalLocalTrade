import { Module } from '@nestjs/common';

import { CartModule } from '../cart/cart.module';
import { OrderController } from './order.controller';
import { OrderRepository } from './order.repo';
import { OrderService } from './order.service';

@Module({
  imports: [CartModule],
  controllers: [OrderController],
  providers: [OrderRepository, OrderService],
  exports: [OrderService, OrderRepository],
})
export class OrderModule {}
