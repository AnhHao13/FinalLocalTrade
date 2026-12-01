import { Injectable } from '@nestjs/common';

import { CACHE_KEYS } from 'src/shared/foundation';
import { CacheService } from 'src/shared/platform';

import { CART_SUCCESS } from './cart.constant';
import { AddCartItemRequestType, UpdateCartItemRequestType } from './dto';
import { CartErrors } from './cart.exception';
import { CartRepository } from './cart.repo';

type CartGroup = {
  sellerId: number;
  items: Awaited<ReturnType<CartRepository['findUserCart']>>;
};

@Injectable()
export class CartService {
  constructor(
    private readonly cartRepository: CartRepository,
    private readonly cacheService: CacheService,
  ) {}

  // ─── Queries ───────────────────────────────────────────────────────

  /**
   * Retrieve the current user's cart items, grouped by seller.
   * Cached to optimize read performance.
   */
  async getCart(userId: number) {
    return this.cacheService.getOrSet(
      CACHE_KEYS.cart.byUser(userId),
      async () => {
        const items = await this.cartRepository.findUserCart(userId);
        const grouped = new Map<number, CartGroup>();

        for (const item of items) {
          const sellerId = item.sku.product.createdById;
          if (!grouped.has(sellerId)) {
            grouped.set(sellerId, {
              sellerId,
              items: [],
            });
          }

          grouped.get(sellerId)?.items.push(item);
        }

        return {
          items,
          groups: Array.from(grouped.values()),
          totalItems: items.reduce((sum, item) => sum + item.quantity, 0),
        };
      },
      300,
    );
  }

  // ─── Commands ──────────────────────────────────────────────────────

  /**
   * Add a new item to the cart or increase its quantity if it already exists.
   * Validates available stock before updating.
   */
  async addItem(userId: number, data: AddCartItemRequestType) {
    const sku = await this.cartRepository.findSkuForCart(data.skuId);
    if (!sku) {
      throw CartErrors.SkuNotFound();
    }

    const existing = await this.cartRepository.findCartItemBySku(
      userId,
      data.skuId,
    );
    const nextQuantity = (existing?.quantity ?? 0) + data.quantity;
    this.assertStockAvailable(sku.stock, nextQuantity);

    const item = await this.cartRepository.addOrUpdateItem(
      userId,
      data.skuId,
      nextQuantity,
    );
    await this.invalidateCartCache(userId);
    return item;
  }

  /**
   * Update the quantity of an existing cart item.
   * Removes the item if the target quantity is 0.
   */
  async updateItem(
    userId: number,
    cartItemId: number,
    data: UpdateCartItemRequestType,
  ) {
    const existing = await this.cartRepository.findCartItemById(
      cartItemId,
      userId,
    );
    if (!existing) {
      throw CartErrors.ItemNotFound();
    }

    if (data.quantity === 0) {
      await this.cartRepository.deleteItem(cartItemId, userId);
      await this.invalidateCartCache(userId);
      return { message: CART_SUCCESS.ITEM_REMOVED };
    }

    this.assertStockAvailable(existing.sku.stock, data.quantity);
    const item = await this.cartRepository.updateQuantity(
      cartItemId,
      userId,
      data.quantity,
    );
    await this.invalidateCartCache(userId);
    return item;
  }

  /**
   * Remove a specific item from the cart entirely.
   */
  async deleteItem(userId: number, cartItemId: number) {
    const existing = await this.cartRepository.findCartItemById(
      cartItemId,
      userId,
    );
    if (!existing) {
      throw CartErrors.ItemNotFound();
    }

    await this.cartRepository.deleteItem(cartItemId, userId);
    await this.invalidateCartCache(userId);
  }

  // ─── Internal Helpers ──────────────────────────────────────────────

  /** Ensure requested quantity does not exceed available stock */
  private assertStockAvailable(stock: number, quantity: number) {
    if (quantity > stock) {
      throw CartErrors.StockExceeded();
    }
  }

  /** Invalidate the cart cache for a specific user after mutations */
  private async invalidateCartCache(userId: number) {
    await this.cacheService.invalidate(CACHE_KEYS.cart.byUser(userId));
  }
}
