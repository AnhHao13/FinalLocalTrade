import type { BankTransferWebhookRequestType } from './dto';

import { PaymentService } from './payment.service';

describe('PaymentService', () => {
  it('resolves paymentCode before createTransactionRecord when missing from webhook payload', async () => {
    const createTransactionRecord = jest.fn().mockResolvedValue(undefined);
    const findPaymentByCode = jest.fn().mockResolvedValue(null);

    const paymentRepository = {
      createTransactionRecord,
      findPaymentByCode,
    };

    const service = new PaymentService(
      paymentRepository as any,
      {} as any,
      {} as any,
      {} as any,
    );

    const data: BankTransferWebhookRequestType = {
      paymentCode: undefined,
      amount: 100000,
      gateway: 'INTERNAL',
      referenceNumber: undefined,
      accountNumber: undefined,
      transactionContent: 'some text PAY-ABCD1234 more text',
      body: undefined,
    };

    const result = await service.handleBankTransferWebhook(data);

    expect(createTransactionRecord).toHaveBeenCalledTimes(1);
    expect(createTransactionRecord).toHaveBeenCalledWith(
      expect.objectContaining({
        paymentCode: 'PAY-ABCD1234',
      }),
    );

    expect(findPaymentByCode).toHaveBeenCalledTimes(1);
    expect(findPaymentByCode).toHaveBeenCalledWith('PAY-ABCD1234');

    expect(result).toEqual({ matched: false, paymentCode: 'PAY-ABCD1234' });
  });
});

