export const ORDER_DEFAULTS = {
  CURRENCY: 'VND',
  INTERNAL_PAYMENT_GATEWAY: 'INTERNAL',
  ORDER_IDEMPOTENCY_TTL_SECONDS: 3600,
  PAYMENT_EXPIRY_HOURS: 24,
  ORDER_CODE_PREFIX: 'ORD',
  PAYMENT_CODE_PREFIX: 'PAY',
} as const;

export const ORDER_MESSAGES = {
  CUSTOMER_CANCELLED_PAYMENT: 'Payment.CancelledByCustomer',
} as const;

export const ORDER_SUCCESS = {
  CREATED: 'Order.Created',
  CANCELLED: 'Order.Cancelled',
} as const;

export type OrderSuccessKey = keyof typeof ORDER_SUCCESS;
