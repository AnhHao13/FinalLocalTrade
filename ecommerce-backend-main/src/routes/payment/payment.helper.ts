import { PAYMENT_PATTERNS } from './payment.constant';

export const extractPaymentCode = (rawValue: string) =>
  rawValue.match(PAYMENT_PATTERNS.PAYMENT_CODE)?.[0];

export const isSameMoneyAmount = (left: number, right: number) =>
  Math.round(left) === Math.round(right);
