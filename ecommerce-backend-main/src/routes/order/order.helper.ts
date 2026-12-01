import { randomUUID } from 'crypto';

import { ORDER_DEFAULTS } from './order.constant';

const CODE_LENGTH = 12;

const buildCode = (prefix: string, length = CODE_LENGTH) =>
  `${prefix}-${randomUUID().replace(/-/g, '').slice(0, length).toUpperCase()}`;

export const buildOrderNumber = () =>
  buildCode(ORDER_DEFAULTS.ORDER_CODE_PREFIX);

export const buildPaymentCode = () =>
  buildCode(ORDER_DEFAULTS.PAYMENT_CODE_PREFIX);

export const buildScopedIdempotencyKey = (
  idempotencyKey: string,
  scope: string | number,
) => `${idempotencyKey}:${scope}`;

export const buildPaymentExpiryDate = (fromDate = new Date()) =>
  new Date(
    fromDate.getTime() + ORDER_DEFAULTS.PAYMENT_EXPIRY_HOURS * 60 * 60 * 1000,
  );
