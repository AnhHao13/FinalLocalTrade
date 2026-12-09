import { PAYMENT_PATTERNS } from './payment.constant';

export const extractPaymentCode = (rawValue: string) => {
  const code = rawValue.match(PAYMENT_PATTERNS.PAYMENT_CODE)?.[1];
  return code ? `PAY-${code.toUpperCase()}` : undefined;
};

export const isSameMoneyAmount = (left: number, right: number) =>
  Math.round(left) === Math.round(right);
