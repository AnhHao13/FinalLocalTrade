import { Module } from '@nestjs/common';

import { NotificationModule } from '../notification/notification.module';
import {
  MoMoGateway,
  PaymentGatewayFactory,
  SePayGateway,
  VNPayGateway,
} from './gateways';
import { PaymentController } from './payment.controller';
import { PaymentRepository } from './payment.repo';
import { PaymentService } from './payment.service';
import { SellerPayoutRepository } from './seller-payout.repo';
import { SellerPayoutService } from './seller-payout.service';

@Module({
  imports: [NotificationModule],
  controllers: [PaymentController],
  providers: [
    PaymentRepository,
    SellerPayoutRepository,
    PaymentService,
    SellerPayoutService,
    // Gateway providers
    MoMoGateway,
    VNPayGateway,
    SePayGateway,
    PaymentGatewayFactory,
  ],
  exports: [PaymentService, SellerPayoutService, PaymentGatewayFactory],
})
export class PaymentModule {}
