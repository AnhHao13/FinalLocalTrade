import {
  OrderChannel,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from 'src/shared/foundation';

import {
  canCustomerCancelOrder,
  resolveInitialOrderLifecycle,
} from './order.policy';

describe('order.policy', () => {
  it('does not allow cancelling a paid bank transfer order waiting for pickup', () => {
    expect(
      canCustomerCancelOrder({
        orderStatus: OrderStatus.PENDING_PICKUP,
        paymentMethod: PaymentMethod.BANK_TRANSFER,
        paymentStatus: PaymentStatus.SUCCESS,
      }),
    ).toBe(false);
  });

  it('marks POS store cash orders as delivered immediately', () => {
    const now = new Date('2026-03-19T00:00:00.000Z');

    expect(
      resolveInitialOrderLifecycle(
        OrderChannel.POS,
        PaymentMethod.STORE_CASH,
        now,
      ),
    ).toEqual({
      status: OrderStatus.DELIVERED,
      confirmedAt: now,
      deliveredAt: now,
    });
  });
});
