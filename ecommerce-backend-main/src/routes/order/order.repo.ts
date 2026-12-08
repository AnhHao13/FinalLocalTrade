import { Injectable } from '@nestjs/common';
import { Prisma } from 'generated/prisma/client';

import { PrismaService } from 'src/shared/platform';
import {
  Filter,
  PaginatedResponse,
  PaginationQueryBuilder,
  PaginationWithSortType,
} from 'src/shared/http';

const ORDER_INCLUDE = {
  payment: true,
  items: {
    orderBy: { id: 'asc' as const },
  },
} as const;

type OrderWithDetails = Prisma.OrderGetPayload<{
  include: typeof ORDER_INCLUDE;
}>;

@Injectable()
export class OrderRepository {
  constructor(private readonly prismaService: PrismaService) {}

  // ─── Queries ───────────────────────────────────────────────────────

  /** Paginated list of orders for a user with payment and items */
  async listUserOrders(
    userId: number,
    query: PaginationWithSortType,
    filters: Filter[] = [],
  ): Promise<PaginatedResponse<OrderWithDetails>> {
    const builder = new PaginationQueryBuilder({
      ...query,
      filters,
      allowedFilterFields: ['status', 'createdAt', 'paymentId'],
      allowedSortFields: ['id', 'createdAt', 'updatedAt'],
      baseWhere: {
        userId,
        deletedAt: null,
      },
    });

    const [items, totalItems] = await Promise.all([
      this.prismaService.order.findMany({
        where: builder.where,
        orderBy: builder.orderBy,
        skip: builder.skip,
        take: builder.take,
        include: ORDER_INCLUDE,
      }),
      this.prismaService.order.count({ where: builder.where }),
    ]);

    return builder.createResponse(items, totalItems);
  }

  /** Find a specific order by ID scoped to a user */
  async findUserOrderById(orderId: number, userId: number) {
    return this.prismaService.order.findFirst({
      where: {
        id: orderId,
        userId,
        deletedAt: null,
      },
      include: ORDER_INCLUDE,
    });
  }

  /** Find an order by ID (admin/internal use — no user scope) */
  async findOrderById(orderId: number) {
    return this.prismaService.order.findFirst({
      where: { id: orderId, deletedAt: null },
      include: ORDER_INCLUDE,
    });
  }

  // ─── Order Creation Lookups ────────────────────────────────────────

  /**
   * Fetch cart items for order creation, with product translations.
   * Used by OrderService.createOrder to build order lines.
   */
  async findCartItemsForOrder(cartItemIds: number[], userId: number) {
    return this.prismaService.cartItem.findMany({
      where: {
        id: { in: cartItemIds },
        userId,
        sku: {
          deletedAt: null,
          product: {
            deletedAt: null,
            OR: [
              { ocop: null },
              { ocop: { status: 'VERIFIED' }, publishedAt: { not: null } },
            ],
          },
        },
      },
      include: {
        sku: {
          include: {
            product: {
              include: {
                productTranslations: {
                  where: { deletedAt: null },
                  orderBy: { languageId: 'asc' },
                },
              },
            },
          },
        },
      },
    });
  }

  /**
   * Find a shipping address by ID, scoped to a user.
   * Used to resolve the receiver when creating an order by shippingAddressId.
   */
  async findShippingAddress(addressId: number, userId: number) {
    return this.prismaService.userAddress.findFirst({
      where: {
        id: addressId,
        userId,
        deletedAt: null,
      },
    });
  }
}
