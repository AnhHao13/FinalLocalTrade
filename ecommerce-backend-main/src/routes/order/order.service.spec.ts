import { ConflictException } from '@nestjs/common';

import {
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from 'src/shared/foundation';
import { OrderService } from './order.service';

describe('OrderService', () => {
  it('rejects cancelling orders outside cancellable states', async () => {
    const orderRepository = {
      findUserOrderById: jest.fn().mockResolvedValue({
        id: 1,
        status: OrderStatus.DELIVERED,
        paymentId: 10,
        payment: { method: PaymentMethod.COD },
        items: [],
      }),
    };

    const service = new OrderService(
      orderRepository as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    await expect(
      service.cancelOrder(1, 1, { reason: 'no longer needed' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects cancelling paid bank transfer orders after payment success', async () => {
    const orderRepository = {
      findUserOrderById: jest.fn().mockResolvedValue({
        id: 1,
        status: OrderStatus.PENDING_PICKUP,
        paymentId: 10,
        payment: {
          method: PaymentMethod.BANK_TRANSFER,
          status: PaymentStatus.SUCCESS,
        },
        items: [],
      }),
    };

    const service = new OrderService(
      orderRepository as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );

    await expect(
      service.cancelOrder(1, 1, { reason: 'no longer needed' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
