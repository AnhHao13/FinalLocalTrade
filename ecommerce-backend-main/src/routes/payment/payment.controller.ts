import { timingSafeEqual } from 'node:crypto';
import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  Logger,
  Param,
  Post,
  UnauthorizedException,
} from '@nestjs/common';

import {
  ActiveUser,
  Auth,
  CreatedMessage,
  IsPublic,
  SkipResponseTransform,
} from 'src/shared/http';
import { AuthMethod } from 'src/shared/foundation';
import type { AccessTokenPayload } from 'src/shared/foundation';
import { SettingsService } from 'src/shared/platform';

import { BankTransferWebhookRequestDto, PaymentCodeParamsDto } from './dto';
import { SePayWebhookDto } from './dto/payment.dto';
import { PAYMENT_SUCCESS } from './payment.constant';
import { extractPaymentCode } from './payment.helper';
import { PaymentService } from './payment.service';

@Controller('payments')
export class PaymentController {
  private readonly logger = new Logger(PaymentController.name);

  constructor(
    private readonly paymentService: PaymentService,
    private readonly settings: SettingsService,
  ) {}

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

  @Post('webhook/sepay')
  @IsPublic()
  @SkipResponseTransform()
  @HttpCode(200)
  async receiveSePay(
    @Headers('authorization') authorization: string | undefined,
    @Body() body: SePayWebhookDto,
  ) {
    const secret = this.settings.get('SEPAY_WEBHOOK_API_KEY');
    const expected = Buffer.from(`Apikey ${secret ?? ''}`);
    const supplied = Buffer.from(authorization ?? '');
    if (
      !secret ||
      expected.length !== supplied.length ||
      !timingSafeEqual(expected, supplied)
    ) {
      throw new UnauthorizedException();
    }
    const account = this.settings.get('SEPAY_BANK_ACCOUNT_NO');
    const toAccount =
      !!account && [body.accountNumber, body.subAccount].includes(account);
    if (body.transferType !== 'in' || !toAccount) {
      this.logger.warn(
        `Ignoring SePay webhook ${body.id}: ${body.transferType} transfer not to the configured account`,
      );
    } else {
      await this.paymentService.handleBankTransferWebhook({
        amount: body.transferAmount,
        gateway: 'SEPAY',
        providerEventId: `sepay:${body.id}`,
        referenceNumber: body.referenceCode,
        accountNumber: body.accountNumber,
        transactionContent: body.content,
        paymentCode:
          extractPaymentCode(body.code ?? '') ??
          extractPaymentCode(body.content),
      });
    }
    return { success: true };
  }
}
