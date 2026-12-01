// src/shared/foundation/types/payment.type.ts

/** Supported payment gateway identifiers */
export type PaymentGatewayName =
  | 'vnpay'
  | 'momo'
  | 'zalopay'
  | 'stripe'
  | 'cod'
  | (string & {});

/** Payment creation request */
export interface CreatePaymentRequest {
  /** Amount in smallest currency unit (VND đồng, USD cents) */
  amount: number;
  /** ISO 4217 currency code (e.g., 'VND', 'USD') */
  currency: string;
  /** Internal order reference ID */
  orderId: string | number;
  /** Human-readable payment description */
  description?: string;
  /** Return URL after payment completion */
  returnUrl?: string;
  /** Server-to-server webhook URL for payment notifications */
  webhookUrl?: string;
  /** Client IP address (required by some gateways) */
  clientIp?: string;
  /** Gateway-specific metadata */
  metadata?: Record<string, unknown>;
}

/** Response from payment gateway after initiating payment */
export interface PaymentResponse {
  success: boolean;
  /** Gateway-assigned transaction ID */
  transactionId?: string;
  /** URL to redirect user for payment (redirect-based flows) */
  paymentUrl?: string;
  /** Gateway-specific status code */
  gatewayStatus?: string;
  /** Error details if creation failed */
  error?: string;
  /** Raw gateway response (for logging/debugging) */
  rawResponse?: Record<string, unknown>;
}

/** Result of verifying a payment callback/webhook */
export interface PaymentVerification {
  /** Whether the webhook signature/data is authentic */
  isValid: boolean;
  /** Gateway transaction ID */
  transactionId: string;
  /** Verified amount in smallest currency unit */
  amount: number;
  /** Payment outcome */
  status: 'success' | 'failed' | 'pending';
  /** Raw verification data */
  rawData?: Record<string, unknown>;
}

/** Refund request */
export interface RefundRequest {
  /** Original gateway transaction ID */
  transactionId: string;
  /** Refund amount in smallest currency unit (partial or full) */
  amount: number;
  /** Reason for refund */
  reason?: string;
}

/** Refund response */
export interface RefundResponse {
  success: boolean;
  /** Gateway-assigned refund ID */
  refundId?: string;
  /** Error details if refund failed */
  error?: string;
}
