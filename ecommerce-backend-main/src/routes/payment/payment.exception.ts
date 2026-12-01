import { createErrorFactory } from 'src/shared/foundation';
import { PAYMENT_ERROR_REGISTRY } from './payment.error';

const create = createErrorFactory(PAYMENT_ERROR_REGISTRY);

export const PaymentErrors = {
  NotFound: () => create('PAYMENT_NOT_FOUND', { field: 'paymentCode' }),
  Forbidden: () => create('PAYMENT_FORBIDDEN'),
  AmountMismatch: () => create('PAYMENT_AMOUNT_MISMATCH'),
  Expired: () => create('PAYMENT_EXPIRED'),
  CancelledByCustomer: () => create('CUSTOMER_CANCELLED_PAYMENT'),
  UnsupportedGateway: () => create('PAYMENT_UNSUPPORTED_GATEWAY'),
  GatewayRequestFailed: () => create('PAYMENT_GATEWAY_REQUEST_FAILED'),
  GatewayNotConfigured: () => create('PAYMENT_GATEWAY_NOT_CONFIGURED'),
} as const;
