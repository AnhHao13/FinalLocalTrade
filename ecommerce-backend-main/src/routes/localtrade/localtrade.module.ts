import { Module } from '@nestjs/common';

import { CartModule } from '../cart/cart.module';
import { PaymentModule } from '../payment/payment.module';
import { LocalTradeController } from './localtrade.controller';
import { LocalTradeOrders } from './localtrade-orders.service';
import { OcopService } from './ocop.service';
import { AdminSettings } from './admin-settings.service';

@Module({
  imports: [CartModule, PaymentModule],
  controllers: [LocalTradeController],
  providers: [OcopService, LocalTradeOrders, AdminSettings],
})
export class LocalTradeModule {}
