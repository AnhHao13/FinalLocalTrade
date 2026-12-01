import * as crypto from 'crypto';
import { Injectable, Logger } from '@nestjs/common';
import { envConfig } from 'src/shared/platform';

import type {
  CreatePaymentUrlParams,
  IPaymentGateway,
  RefundParams,
  WebhookVerificationResult,
} from './payment-gateway.interface';
import { PaymentErrors } from '../payment.exception';

// ─── MoMo API v3 ──────────────────────────────────────────────────────────────
// Docs: https://developers.momo.vn/v3/vi/docs/payment/api/payment-api/

@Injectable()
export class MoMoGateway implements IPaymentGateway {
  readonly gatewayName = 'MOMO';
  private readonly logger = new Logger(MoMoGateway.name);

  private get partnerCode() {
    return envConfig.MOMO_PARTNER_CODE;
  }
  private get accessKey() {
    return envConfig.MOMO_ACCESS_KEY ?? '';
  }
  private get secretKey() {
    return envConfig.MOMO_SECRET_KEY ?? '';
  }
  private get endpoint() {
    return envConfig.MOMO_ENDPOINT;
  }
  private get isMockMode() {
    return envConfig.PAYMENT_MOCK_MODE;
  }

  private ensureConfigured() {
    const isConfigured = Boolean(this.accessKey && this.secretKey);
    if (!isConfigured) {
      throw PaymentErrors.GatewayNotConfigured();
    }
  }

  async createPaymentUrl(params: CreatePaymentUrlParams): Promise<string> {
    if (this.isMockMode) {
      return `http://localhost:3000/mock-momo?paymentCode=${params.paymentCode}&amount=${params.amount}`;
    }

    this.ensureConfigured();

    const requestId = `${params.paymentCode}-${Date.now()}`;
    const orderId = params.paymentCode;
    const requestType = 'payWithMethod';
    const extraData = Buffer.from(
      JSON.stringify(params.extraData ?? {}),
    ).toString('base64');
    const ipnUrl = params.returnUrl.replace(
      '/payments/',
      '/payments/webhook/momo?ref=',
    );

    const rawSignature = [
      `accessKey=${this.accessKey}`,
      `amount=${params.amount}`,
      `extraData=${extraData}`,
      `ipnUrl=${ipnUrl}`,
      `orderId=${orderId}`,
      `orderInfo=${params.description}`,
      `partnerCode=${this.partnerCode}`,
      `redirectUrl=${params.returnUrl}`,
      `requestId=${requestId}`,
      `requestType=${requestType}`,
    ].join('&');

    const signature = crypto
      .createHmac('sha256', this.secretKey)
      .update(rawSignature)
      .digest('hex');

    const res = await fetch(this.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        partnerCode: this.partnerCode,
        requestId,
        amount: params.amount,
        orderId,
        orderInfo: params.description,
        redirectUrl: params.returnUrl,
        ipnUrl,
        extraData,
        requestType,
        signature,
        lang: 'vi',
      }),
    });

    const data = (await res.json()) as { payUrl?: string; message?: string };
    if (!data.payUrl) {
      this.logger.error('MoMo createPaymentUrl failed', data);
      throw PaymentErrors.GatewayRequestFailed();
    }
    return data.payUrl;
  }

  verifyWebhook(
    rawBody: Record<string, unknown>,
    headers: Record<string, string>,
  ): Promise<WebhookVerificationResult> {
    void headers;
    this.ensureConfigured();
    const b = rawBody as Record<string, string | number>;

    const rawSignature = [
      `accessKey=${this.accessKey}`,
      `amount=${b.amount}`,
      `extraData=${b.extraData}`,
      `message=${b.message}`,
      `orderId=${b.orderId}`,
      `orderInfo=${b.orderInfo}`,
      `orderType=${b.orderType}`,
      `partnerCode=${this.partnerCode}`,
      `payType=${b.payType}`,
      `requestId=${b.requestId}`,
      `responseTime=${b.responseTime}`,
      `resultCode=${b.resultCode}`,
      `transId=${b.transId}`,
    ].join('&');

    const expectedSignature = crypto
      .createHmac('sha256', this.secretKey)
      .update(rawSignature)
      .digest('hex');

    return Promise.resolve({
      isValid: b.signature === expectedSignature,
      paymentCode: String(b.orderId),
      amount: Number(b.amount),
      status: Number(b.resultCode) === 0 ? 'SUCCESS' : 'FAILED',
      transactionId: String(b.transId),
      rawData: rawBody,
    });
  }

  async refund(
    params: RefundParams,
  ): Promise<{ success: boolean; message: string }> {
    if (this.isMockMode)
      return { success: true, message: 'Mock refund successful' };

    this.ensureConfigured();

    const requestId = `${params.paymentCode}-refund-${Date.now()}`;
    const rawSignature = [
      `accessKey=${this.accessKey}`,
      `amount=${params.amount}`,
      `description=${params.reason}`,
      `orderId=${params.paymentCode}`,
      `partnerCode=${this.partnerCode}`,
      `requestId=${requestId}`,
      `transId=${params.transactionId}`,
    ].join('&');
    const signature = crypto
      .createHmac('sha256', this.secretKey)
      .update(rawSignature)
      .digest('hex');

    const endpoint = envConfig.MOMO_REFUND_ENDPOINT;
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        partnerCode: this.partnerCode,
        orderId: `${params.paymentCode}-refund-${Date.now()}`,
        requestId,
        amount: params.amount,
        transId: params.transactionId,
        lang: 'vi',
        description: params.reason,
        signature,
      }),
    });
    const data = (await res.json()) as { resultCode: number; message: string };
    return { success: data.resultCode === 0, message: data.message };
  }
}
