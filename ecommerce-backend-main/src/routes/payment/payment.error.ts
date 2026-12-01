import { HttpStatus } from '@nestjs/common';
import { ErrorMetadata } from 'src/shared/foundation';

export const PAYMENT_ERROR_REGISTRY = {
  PAYMENT_NOT_FOUND: {
    errorCode: 'ECOMMERCE_PAYMENT_NOT_FOUND',
    messageKey: 'Payment.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Payment not found.',
  },
  PAYMENT_FORBIDDEN: {
    errorCode: 'ECOMMERCE_PAYMENT_FORBIDDEN',
    messageKey: 'Payment.Forbidden',
    status: HttpStatus.FORBIDDEN,
    description: 'You do not have permission to access this payment.',
  },
  PAYMENT_AMOUNT_MISMATCH: {
    errorCode: 'ECOMMERCE_PAYMENT_AMOUNT_MISMATCH',
    messageKey: 'Payment.AmountMismatch',
    status: HttpStatus.CONFLICT,
    description: 'Payment amount does not match the pending payment.',
  },
  PAYMENT_EXPIRED: {
    errorCode: 'ECOMMERCE_PAYMENT_EXPIRED',
    messageKey: 'Payment.Expired',
    status: HttpStatus.CONFLICT,
    description: 'Payment expired after 24 hours.',
  },
  CUSTOMER_CANCELLED_PAYMENT: {
    errorCode: 'ECOMMERCE_CUSTOMER_CANCELLED_PAYMENT',
    messageKey: 'Payment.CancelledByCustomer',
    status: HttpStatus.CONFLICT,
    description: 'Payment was cancelled by customer.',
  },
  PAYMENT_UNSUPPORTED_GATEWAY: {
    errorCode: 'ECOMMERCE_PAYMENT_UNSUPPORTED_GATEWAY',
    messageKey: 'Payment.UnsupportedGateway',
    status: HttpStatus.BAD_REQUEST,
    description: 'Payment gateway is not supported.',
  },
  PAYMENT_GATEWAY_REQUEST_FAILED: {
    errorCode: 'ECOMMERCE_PAYMENT_GATEWAY_REQUEST_FAILED',
    messageKey: 'Payment.GatewayRequestFailed',
    status: HttpStatus.BAD_GATEWAY,
    description: 'Payment gateway request failed.',
  },
  PAYMENT_GATEWAY_NOT_CONFIGURED: {
    errorCode: 'ECOMMERCE_PAYMENT_GATEWAY_NOT_CONFIGURED',
    messageKey: 'Payment.GatewayNotConfigured',
    status: HttpStatus.SERVICE_UNAVAILABLE,
    description: 'Payment gateway is not configured.',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type PaymentErrorKey = keyof typeof PAYMENT_ERROR_REGISTRY;
