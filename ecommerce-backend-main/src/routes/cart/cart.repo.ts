import { Injectable } from '@nestjs/common';

import { PrismaService } from 'src/shared/platform';

@Injectable()
export class CartRepository {
  constructor(private readonly prismaService: PrismaService) {}

  private readonly cartInclude = {
    sku: {
      include: {
        product: {
          include: {
            brand: {
              select: { id: true, name: true, logo: true },
            },
            categories: {
              where: { deletedAt: null },
              select: { id: true, name: true, logo: true },
            },
          },
        },
      },
    },
  };

  // ─── Queries ───────────────────────────────────────────────────────

  /** Fetch all cart items for a user, sorted by recency */
  async findUserCart(userId: number) {
    return this.prismaService.cartItem.findMany({
      where: { userId },
      orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
      include: this.cartInclude,
    });
  }

  /** Find a specific cart item securely by ID and user */
  async findCartItemById(id: number, userId: number) {
    return this.prismaService.cartItem.findFirst({
      where: { id, userId },
      include: this.cartInclude,
    });
  }

  /** Look up an existing cart item by its SKU to handle quantity bumping */
  async findCartItemBySku(userId: number, skuId: number) {
    return this.prismaService.cartItem.findUnique({
      where: {
        userId_skuId: {
          userId,
          skuId,
        },
      },
      include: this.cartInclude,
    });
  }

  /** Validate a SKU exists and fetch its stock for cart addition */
  async findSkuForCart(skuId: number) {
    return this.prismaService.sKU.findFirst({
      where: {
        id: skuId,
        deletedAt: null,
        product: {
          deletedAt: null,
          OR: [
            { ocop: null },
            { ocop: { status: 'VERIFIED' }, publishedAt: { not: null } },
          ],
        },
      },
      include: {
        product: {
          include: {
            brand: { select: { id: true, name: true, logo: true } },
          },
        },
      },
    });
  }

  // ─── Commands ──────────────────────────────────────────────────────

  /** Add a new cart item or update its quantity via upsert */
  async addOrUpdateItem(userId: number, skuId: number, quantity: number) {
    return this.prismaService.cartItem.upsert({
      where: {
        userId_skuId: {
          userId,
          skuId,
        },
      },
      update: {
        quantity,
      },
      create: {
        userId,
        skuId,
        quantity,
      },
      include: this.cartInclude,
    });
  }

  /** Explicitly set the quantity of a cart item */
  async updateQuantity(id: number, userId: number, quantity: number) {
    return this.prismaService.cartItem.update({
      where: { id, userId },
      data: { quantity },
      include: this.cartInclude,
    });
  }

  /** Remove a single item from the cart */
  async deleteItem(id: number, userId: number) {
    return this.prismaService.cartItem.delete({
      where: { id, userId },
    });
  }

  /** Bulk remove items from the cart (typically after successful order) */
  async deleteItemsByIds(userId: number, cartItemIds: number[]) {
    return this.prismaService.cartItem.deleteMany({
      where: {
        userId,
        id: { in: cartItemIds },
      },
    });
  }
}
