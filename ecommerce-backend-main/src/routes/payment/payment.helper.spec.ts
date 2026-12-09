import { extractPaymentCode } from './payment.helper';

describe('extractPaymentCode', () => {
  it('reads codes with the dash', () => {
    expect(extractPaymentCode('thanh toan PAY-FBBCB731169A')).toBe(
      'PAY-FBBCB731169A',
    );
  });

  it('reads codes when the bank strips the dash', () => {
    expect(
      extractPaymentCode('MBVCB.17435380342.PAYFBBCB731169A.CT tu 0123'),
    ).toBe('PAY-FBBCB731169A');
  });

  it('normalises lower case content', () => {
    expect(extractPaymentCode('payfbbcb731169a')).toBe('PAY-FBBCB731169A');
  });

  it('ignores content without a code', () => {
    expect(extractPaymentCode('PAYMENT FOR ORDER')).toBeUndefined();
  });
});
