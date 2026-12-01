/**
 * Payment Gateway Strategy — shared interface for all payment gateways.
 * Each gateway (MoMo, VNPay, SePay) implements this interface.
 */
export interface CreatePaymentUrlParams {
  paymentCode: string;
  amount: number; // VND
  description: string;
  returnUrl: string;
  ipAddress?: string;
  extraData?: Record<string, unknown>;
}

export interface WebhookVerificationResult {
  isValid: boolean;
  paymentCode: string | null;
  amount: number;
  status: 'SUCCESS' | 'FAILED' | 'CANCELLED';
  transactionId?: string;
  rawData: Record<string, unknown>;
}

export interface RefundParams {
  paymentCode: string;
  transactionId: string;
  amount: number;
  reason: string;
}

export interface IPaymentGateway {
  readonly gatewayName: string;

  /**
   * Create a redirect URL for the payment page.
   */
  createPaymentUrl(params: CreatePaymentUrlParams): Promise<string>;

  /**
   * Verify an incoming webhook / IPN from the gateway.
   */
  verifyWebhook(
    rawBody: Record<string, unknown>,
    headers: Record<string, string>,
  ): Promise<WebhookVerificationResult>;

  /**
   * Initiate a refund (optional for some gateways).
   */
  refund?(params: RefundParams): Promise<{ success: boolean; message: string }>;
}
