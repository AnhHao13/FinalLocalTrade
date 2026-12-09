export const PAYMENT_MESSAGES = {
  PAYMENT_AMOUNT_MISMATCH: 'Payment.AmountMismatch',
  PAYMENT_EXPIRED: 'Payment.Expired',
  CUSTOMER_CANCELLED_PAYMENT: 'Payment.CancelledByCustomer',
} as const;

export const PAYMENT_SUCCESS = {
  WEBHOOK_PROCESSED: 'Payment.WebhookProcessed',
} as const;

export type PaymentSuccessKey = keyof typeof PAYMENT_SUCCESS;

export const PAYMENT_PATTERNS = {
  PAYMENT_CODE: /PAY-?([A-Z0-9]{8,32})\b/i,
} as const;
