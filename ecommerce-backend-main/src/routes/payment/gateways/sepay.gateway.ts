import { Injectable } from '@nestjs/common';
import { SettingsService } from 'src/shared/platform';

import type {
  CreatePaymentUrlParams,
  IPaymentGateway,
  WebhookVerificationResult,
} from './payment-gateway.interface';
import { PaymentErrors } from '../payment.exception';

// ─── SePay Integration ────────────────────────────────────────────────────────
// SePay auto-matches bank transfer by description content.
// Webhook requires x-api-key (handled by NestJS API_KEY guard upstream).
// Docs: https://sepay.vn/webhooks

@Injectable()
export class SePayGateway implements IPaymentGateway {
  readonly gatewayName = 'SEPAY';

  constructor(private readonly settings: SettingsService) {}

  private get bankAccountNo() {
    return this.settings.get('SEPAY_BANK_ACCOUNT_NO') ?? '';
  }
  private get bankCode() {
    return this.settings.get('SEPAY_BANK_CODE') ?? '';
  }
  private get accountName() {
    return this.settings.get('SEPAY_ACCOUNT_NAME') ?? '';
  }

  private ensureConfigured() {
    const isConfigured = Boolean(
      this.bankAccountNo && this.bankCode && this.accountName,
    );
    if (!isConfigured) {
      throw PaymentErrors.GatewayNotConfigured();
    }
  }

  /**
   * SePay is bank-transfer based — returns account info + VietQR URL
   * instead of a web redirect. The client displays this to the user.
   */
  createPaymentUrl(params: CreatePaymentUrlParams): Promise<string> {
    this.ensureConfigured();

    const content = params.paymentCode;
    const qrUrl =
      `https://img.vietqr.io/image/${this.bankCode}-${this.bankAccountNo}-compact2.png` +
      `?amount=${params.amount}&addInfo=${encodeURIComponent(content)}&accountName=${encodeURIComponent(this.accountName)}`;

    return Promise.resolve(
      JSON.stringify({
        type: 'BANK_TRANSFER_QRCODE',
        bankCode: this.bankCode,
        accountNumber: this.bankAccountNo,
        accountName: this.accountName,
        amount: params.amount,
        transferContent: content,
        qrCodeUrl: qrUrl,
      }),
    );
  }

  /**
   * Verify SePay webhook.
   * Auth is done by API_KEY guard — we only extract the payload here.
   */
  verifyWebhook(
    rawBody: Record<string, unknown>,
    headers: Record<string, string>,
  ): Promise<WebhookVerificationResult> {
    void headers;
    this.ensureConfigured();
    const body = rawBody as {
      transferAmount?: number;
      content?: string;
      referenceCode?: string;
    };

    const amount = Number(body.transferAmount ?? 0);
    const paymentCode = this.extractPaymentCode(body.content ?? '');

    return Promise.resolve({
      isValid: true, // Auth handled upstream by API_KEY guard
      paymentCode,
      amount,
      status: amount > 0 ? 'SUCCESS' : 'FAILED',
      transactionId: body.referenceCode,
      rawData: rawBody,
    });
  }

  private extractPaymentCode(content: string): string | null {
    // Match codes like: PAY-20260319-ABCDEF or cuid (24 chars)
    const match =
      content.toUpperCase().match(/PAY[-_][A-Z0-9]+[-_][A-Z0-9]+/) ??
      content.match(/[a-z0-9]{20,}/i);
    return match ? match[0].toUpperCase() : null;
  }
}
