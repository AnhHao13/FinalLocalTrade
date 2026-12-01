import { ConflictException } from '@nestjs/common';

import { CartService } from './cart.service';

describe('CartService', () => {
  it('rejects when requested quantity exceeds stock', async () => {
    const cartRepository = {
      findSkuForCart: jest.fn().mockResolvedValue({ stock: 3 }),
      findCartItemBySku: jest.fn().mockResolvedValue({ quantity: 2 }),
    };
    const cacheService = {
      invalidate: jest.fn(),
      getOrSet: jest.fn(),
    };

    const service = new CartService(
      cartRepository as any,
      cacheService as any,
    );

    await expect(
      service.addItem(1, { skuId: 10, quantity: 2 }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});
