import { Body, Controller, Get, Param, Post } from '@nestjs/common';

import { ActiveUser, Auth, CreatedMessage } from 'src/shared/http';
import { AuthMethod } from 'src/shared/foundation';
import type { AccessTokenPayload } from 'src/shared/foundation';

import { BankTransferWebhookRequestDto, PaymentCodeParamsDto } from './dto';
import { PAYMENT_SUCCESS } from './payment.constant';
import { PaymentService } from './payment.service';

@Controller('payments')
export class PaymentController {
  constructor(private readonly paymentService: PaymentService) {}

  @Get(':paymentCode')
  getPaymentByCode(
    @Param() params: PaymentCodeParamsDto,
    @ActiveUser() actor: AccessTokenPayload,
  ) {
    return this.paymentService.getPaymentByCode(params.paymentCode, actor);
  }

  @Post('webhook/bank-transfer')
  @Auth(AuthMethod.API_KEY)
  @CreatedMessage(PAYMENT_SUCCESS.WEBHOOK_PROCESSED)
  receiveBankTransferWebhook(@Body() body: BankTransferWebhookRequestDto) {
    return this.paymentService.handleBankTransferWebhook(body);
  }
}
