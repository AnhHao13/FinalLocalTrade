import * as crypto from 'crypto';
import { Injectable } from '@nestjs/common';
import { envConfig } from 'src/shared/platform';

import type {
  CreatePaymentUrlParams,
  IPaymentGateway,
  WebhookVerificationResult,
} from './payment-gateway.interface';
import { PaymentErrors } from '../payment.exception';

// ─── VNPay Integration v2.1.0 ─────────────────────────────────────────────────
// Docs: https://sandbox.vnpayment.vn/apis/

@Injectable()
export class VNPayGateway implements IPaymentGateway {
  readonly gatewayName = 'VNPAY';

  private get tmnCode() {
    return envConfig.VNPAY_TMN_CODE ?? '';
  }
  private get hashSecret() {
    return envConfig.VNPAY_HASH_SECRET ?? '';
  }
  private get paymentUrl() {
    return envConfig.VNPAY_PAYMENT_URL;
  }
  private get isMockMode() {
    return envConfig.PAYMENT_MOCK_MODE;
  }

  private ensureConfigured() {
    const isConfigured = Boolean(this.tmnCode && this.hashSecret);
    if (!isConfigured) {
      throw PaymentErrors.GatewayNotConfigured();
    }
  }

  createPaymentUrl(params: CreatePaymentUrlParams): Promise<string> {
    if (this.isMockMode) {
      return Promise.resolve(
        `http://localhost:3000/mock-vnpay?paymentCode=${params.paymentCode}&amount=${params.amount}`,
      );
    }

    this.ensureConfigured();

    const now = new Date();
    const vnpParams: Record<string, string | number> = {
      vnp_Version: '2.1.0',
      vnp_Command: 'pay',
      vnp_TmnCode: this.tmnCode,
      vnp_Locale: 'vn',
      vnp_CurrCode: 'VND',
      vnp_TxnRef: params.paymentCode,
      vnp_OrderInfo: params.description,
      vnp_OrderType: 'other',
      vnp_Amount: params.amount * 100, // VNPay requires x100
      vnp_ReturnUrl: params.returnUrl,
      vnp_IpAddr: params.ipAddress ?? '127.0.0.1',
      vnp_CreateDate: this.formatDate(now),
      vnp_ExpireDate: this.formatDate(new Date(now.getTime() + 15 * 60 * 1000)),
    };

    const sorted = this.sortObject(vnpParams);
    const queryString = Object.entries(sorted)
      .map(
        ([k, v]) =>
          `${k}=${encodeURIComponent(String(v)).replace(/%20/g, '+')}`,
      )
      .join('&');

    const signature = crypto
      .createHmac('sha512', this.hashSecret)
      .update(queryString)
      .digest('hex');

    return Promise.resolve(
      `${this.paymentUrl}?${queryString}&vnp_SecureHash=${signature}`,
    );
  }

  verifyWebhook(
    rawBody: Record<string, unknown>,
    headers: Record<string, string>,
  ): Promise<WebhookVerificationResult> {
    void headers;
    this.ensureConfigured();
    const { vnp_SecureHash, vnp_SecureHashType, ...params } = rawBody as Record<
      string,
      string
    >;
    void vnp_SecureHashType;

    const sorted = this.sortObject(params as Record<string, string | number>);
    const queryString = Object.entries(sorted)
      .map(
        ([k, v]) =>
          `${k}=${encodeURIComponent(String(v)).replace(/%20/g, '+')}`,
      )
      .join('&');

    const expectedSig = crypto
      .createHmac('sha512', this.hashSecret)
      .update(queryString)
      .digest('hex');

    const isValid = vnp_SecureHash === expectedSig;
    const isSuccess = params.vnp_ResponseCode === '00';

    return Promise.resolve({
      isValid,
      paymentCode: params.vnp_TxnRef ?? null,
      amount: Math.round(Number(params.vnp_Amount ?? 0) / 100),
      status: isSuccess ? 'SUCCESS' : 'FAILED',
      transactionId: params.vnp_TransactionNo,
      rawData: rawBody,
    });
  }

  private sortObject(
    obj: Record<string, string | number>,
  ): Record<string, string | number> {
    return Object.fromEntries(
      Object.entries(obj).sort(([a], [b]) => a.localeCompare(b)),
    );
  }

  private formatDate(d: Date): string {
    const p = (n: number) => String(n).padStart(2, '0');
    return `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}${p(d.getSeconds())}`;
  }
}
