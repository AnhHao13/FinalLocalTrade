import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from 'generated/prisma/client';

import {
  OrderChannel,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
  PosTabStatus,
  OUTBOX_AGGREGATE_TYPE,
  OUTBOX_EVENT_TYPE,
} from 'src/shared/foundation';
import { CartRepository } from 'src/routes/cart/cart.repo';
import { CACHE_KEYS } from 'src/shared/foundation';
import {
  buildOrderNumber,
  buildPaymentCode,
  buildPaymentExpiryDate,
  buildScopedIdempotencyKey,
} from './order.helper';
import { ORDER_DEFAULTS, ORDER_MESSAGES } from './order.constant';
import { Filter, PaginationWithSortType } from 'src/shared/http';
import {
  CacheService,
  EmailService,
  IdempotencyService,
  PrismaService,
} from 'src/shared/platform';

import {
  canCustomerCancelOrder,
  isImmediateSuccessfulPayment,
  resolveInitialOrderLifecycle,
  shouldReserveInventoryForPayment,
} from './order.policy';
import {
  CancelOrderRequestType,
  CreateOrderReceiverType,
  CreateOrderRequestType,
} from './dto';
import { OrderErrors } from './order.exception';
import { OrderRepository } from './order.repo';
import type { PreparedOrderLine, SellerOrderGroup } from './order.model';

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly cartRepository: CartRepository,
    private readonly prismaService: PrismaService,
    private readonly idempotencyService: IdempotencyService,
    private readonly cacheService: CacheService,
    private readonly email?: EmailService,
  ) {}

  async getOrders({
    userId,
    query,
    filters = [],
  }: {
    userId: number;
    query: PaginationWithSortType;
    filters?: Filter[];
  }) {
    return this.orderRepository.listUserOrders(userId, query, filters);
  }

  async getOrderById(userId: number, orderId: number) {
    const order = await this.orderRepository.findUserOrderById(orderId, userId);
    if (!order) {
      throw OrderErrors.NotFound();
    }

    return order;
  }

  async createOrder(userId: number, data: CreateOrderRequestType) {
    const idempotencyKey = this.buildCreateOrderIdempotencyKey(
      userId,
      data.idempotencyKey,
    );
    const idem = await this.idempotencyService.check(
      idempotencyKey,
      ORDER_DEFAULTS.ORDER_IDEMPOTENCY_TTL_SECONDS,
    );
    if (idem.isDuplicate && idem.cachedResult) {
      return idem.cachedResult;
    }
    if (idem.isDuplicate) {
      throw OrderErrors.AlreadyProcessing();
    }

    try {
      const cartItems = await this.orderRepository.findCartItemsForOrder(
        data.cartItemIds,
        userId,
      );

      if (cartItems.length !== data.cartItemIds.length) {
        throw OrderErrors.CartItemsNotFound();
      }

      const receiver = await this.resolveReceiver(userId, data);
      const lines = cartItems.map<PreparedOrderLine>((item) => ({
        skuId: item.skuId,
        quantity: item.quantity,
        skuValue: item.sku.value,
        skuPrice: item.sku.price,
        image: item.sku.image,
        productId: item.sku.productId,
        productName: item.sku.product.name,
        translations: item.sku.product.productTranslations,
        sellerId: item.sku.product.createdById,
      }));

      const result = await this.createOrdersFromLines({
        userId,
        lines: this.normalizePreparedLines(lines),
        receiver,
        paymentMethod: data.paymentMethod,
        note: data.note,
        channel: OrderChannel.ONLINE,
        createdById: userId,
        idempotencyKey: data.idempotencyKey,
        clearCartItemIds: data.cartItemIds,
      });

      await this.idempotencyService.save(
        idempotencyKey,
        result,
        ORDER_DEFAULTS.ORDER_IDEMPOTENCY_TTL_SECONDS,
      );

      if (this.email) {
        void this.prismaService.user
          .findUnique({ where: { id: userId }, select: { email: true } })
          .then((user) =>
            this.email?.sendNotice(
              user?.email ?? null,
              'LocalTrade đã nhận đơn hàng',
              'Đơn hàng đã được tạo. Bạn có thể xem thông tin và trạng thái tại mục Đơn hàng của tôi.',
            ),
          )
          .catch((error: unknown) =>
            this.logger.warn(`Không gửi được email đơn hàng: ${String(error)}`),
          );
      }
      return result;
    } catch (error) {
      await this.idempotencyService.release(idempotencyKey);
      throw error;
    }
  }

  async cancelOrder(
    userId: number,
    orderId: number,
    data: CancelOrderRequestType,
  ) {
    const order = await this.orderRepository.findUserOrderById(orderId, userId);
    if (!order) {
      throw OrderErrors.NotFound();
    }

    this.assertOrderCanBeCancelled({
      orderStatus: order.status,
      paymentMethod: order.payment.method,
      paymentStatus: order.payment.status,
    });

    await this.prismaService.$transaction(async (tx) => {
      for (const item of order.items) {
        if (!item.skuId) {
          throw OrderErrors.InvalidOrderItem();
        }

        await tx.sKU.update({
          where: { id: item.skuId },
          data: {
            stock: { increment: item.quantity },
            reservedStock: {
              decrement:
                order.payment.method === PaymentMethod.BANK_TRANSFER
                  ? item.quantity
                  : 0,
            },
            version: { increment: 1 },
          },
        });
      }

      await tx.payment.update({
        where: { id: order.paymentId },
        data: {
          status: PaymentStatus.CANCELLED,
          cancelledAt: new Date(),
          failureReason:
            data.reason ?? ORDER_MESSAGES.CUSTOMER_CANCELLED_PAYMENT,
        },
      });

      await tx.order.update({
        where: { id: orderId },
        data: {
          status: OrderStatus.CANCELLED,
          cancelReason: data.reason ?? null,
          cancelledAt: new Date(),
        },
      });

      await tx.outboxEvent.createMany({
        data: this.buildOrderCancelledOutboxEvents(orderId, userId),
      });
    });

    await this.invalidateOrderCache(userId);
    return this.getOrderById(userId, orderId);
  }

  async createOrdersFromLines(args: {
    userId: number;
    lines: PreparedOrderLine[];
    receiver: CreateOrderReceiverType;
    paymentMethod: PaymentMethod;
    note?: string;
    channel: OrderChannel;
    createdById: number;
    idempotencyKey: string;
    clearCartItemIds?: number[];
    posTabId?: number;
  }) {
    this.assertOrderLines(args.lines);
    const groupedLines = this.groupLinesBySeller(args.lines);
    if (args.posTabId && groupedLines.length !== 1) {
      throw OrderErrors.PosMultiShopNotSupported();
    }

    const createdOrders = await this.prismaService.$transaction(async (tx) => {
      const orders: Array<{ id: number; paymentId: number }> = [];

      for (const group of groupedLines) {
        const { sellerId, lines } = group;
        const totalAmount = lines.reduce(
          (sum, line) => sum + line.quantity * line.skuPrice,
          0,
        );
        const shouldReserveInventory = shouldReserveInventoryForPayment(
          args.paymentMethod,
        );
        const isPaidImmediately = isImmediateSuccessfulPayment(
          args.channel,
          args.paymentMethod,
        );
        const now = new Date();
        const lifecycle = resolveInitialOrderLifecycle(
          args.channel,
          args.paymentMethod,
          now,
        );
        const scopedIdempotencyKey = buildScopedIdempotencyKey(
          args.idempotencyKey,
          sellerId,
        );

        for (const line of lines) {
          const updated = await tx.sKU.updateMany({
            where: {
              id: line.skuId,
              deletedAt: null,
              stock: { gte: line.quantity },
            },
            data: {
              stock: { decrement: line.quantity },
              ...(shouldReserveInventory
                ? {
                    reservedStock: { increment: line.quantity },
                  }
                : {}),
              version: { increment: 1 },
            },
          });

          if (updated.count === 0) {
            throw OrderErrors.StockExceeded();
          }
        }

        const payment = await tx.payment.create({
          data: {
            amount: totalAmount,
            currency: ORDER_DEFAULTS.CURRENCY,
            method: args.paymentMethod,
            status: isPaidImmediately
              ? PaymentStatus.SUCCESS
              : PaymentStatus.PENDING,
            gateway: ORDER_DEFAULTS.INTERNAL_PAYMENT_GATEWAY,
            code: buildPaymentCode(),
            idempotencyKey: scopedIdempotencyKey,
            expiresAt: shouldReserveInventory
              ? buildPaymentExpiryDate(now)
              : null,
            paidAt: isPaidImmediately ? now : null,
          },
        });

        const order = await tx.order.create({
          data: {
            orderNumber: buildOrderNumber(),
            idempotencyKey: scopedIdempotencyKey,
            userId: args.userId,
            status: lifecycle.status,
            channel: args.channel,
            subtotal: totalAmount,
            totalAmount,
            shippingFee: 0,
            taxAmount: 0,
            discountAmount: 0,
            currency: ORDER_DEFAULTS.CURRENCY,
            receiver: args.receiver,
            note: args.note,
            shopId: sellerId,
            paymentId: payment.id,
            createdById: args.createdById,
            ...(args.posTabId ? { posTabId: args.posTabId } : {}),
            ...(lifecycle.confirmedAt
              ? { confirmedAt: lifecycle.confirmedAt }
              : {}),
            ...(lifecycle.deliveredAt
              ? { deliveredAt: lifecycle.deliveredAt }
              : {}),
            items: {
              create: lines.map((line) => ({
                productName: line.productName,
                skuPrice: line.skuPrice,
                image: line.image,
                skuValue: line.skuValue,
                skuId: line.skuId,
                quantity: line.quantity,
                productId: line.productId,
                productTranslations: line.translations as Prisma.InputJsonValue,
              })),
            },
            products: {
              connect: Array.from(
                new Set(lines.map((line) => line.productId)),
              ).map((productId) => ({ id: productId })),
            },
          },
          include: {
            payment: true,
            items: true,
          },
        });

        orders.push(order);
      }

      if (args.posTabId) {
        const updatedTab = await tx.posTab.updateMany({
          where: {
            id: args.posTabId,
            status: PosTabStatus.OPEN,
          },
          data: {
            status: PosTabStatus.CHECKED_OUT,
            checkedOutAt: new Date(),
            customerId: args.userId,
          },
        });

        if (updatedTab.count === 0) {
          throw OrderErrors.PosTabAlreadyCheckedOut();
        }
      }

      if (args.clearCartItemIds?.length) {
        await tx.cartItem.deleteMany({
          where: {
            userId: args.userId,
            id: { in: args.clearCartItemIds },
          },
        });
      }

      await tx.outboxEvent.createMany({
        data: this.buildOrdersCreatedOutboxEvents(orders),
      });

      return orders;
    });

    await this.invalidateOrderCache(args.userId);

    return {
      orders: createdOrders,
      totalOrders: createdOrders.length,
    };
  }

  private buildOrderCancelledOutboxEvents(orderId: number, userId: number) {
    return [
      {
        aggregateType: OUTBOX_AGGREGATE_TYPE.ORDER,
        aggregateId: String(orderId),
        eventType: OUTBOX_EVENT_TYPE.ORDER_CANCELLED,
        payload: { orderId, userId },
      },
    ];
  }

  private buildOrdersCreatedOutboxEvents(
    orders: Array<{
      id: number;
      paymentId: number;
    }>,
  ) {
    return orders.flatMap((order) => [
      {
        aggregateType: OUTBOX_AGGREGATE_TYPE.ORDER,
        aggregateId: String(order.id),
        eventType: OUTBOX_EVENT_TYPE.ORDER_CREATED,
        payload: { orderId: order.id, paymentId: order.paymentId },
      },
      {
        aggregateType: OUTBOX_AGGREGATE_TYPE.PAYMENT,
        aggregateId: String(order.paymentId),
        eventType: OUTBOX_EVENT_TYPE.PAYMENT_REQUESTED,
        payload: { orderId: order.id, paymentId: order.paymentId },
      },
    ]);
  }

  private async resolveReceiver(
    userId: number,
    data: CreateOrderRequestType,
  ): Promise<CreateOrderReceiverType> {
    if (data.receiver) {
      return data.receiver;
    }

    if (!data.shippingAddressId) {
      throw OrderErrors.ShippingReceiverRequired();
    }

    const address = await this.orderRepository.findShippingAddress(
      data.shippingAddressId,
      userId,
    );

    if (!address) {
      throw OrderErrors.ShippingAddressNotFound();
    }

    return {
      recipientName: address.recipientName,
      phoneNumber: address.phoneNumber,
      detail: address.detail,
      wardName: address.wardName,
      districtName: address.districtName,
      provinceName: address.provinceName,
      countryCode: address.countryCode,
      note: address.note ?? undefined,
    };
  }

  private async invalidateOrderCache(userId: number) {
    await Promise.all([
      this.cacheService.invalidateByPrefix(CACHE_KEYS.order.PREFIX),
      this.cacheService.invalidateByPrefix(CACHE_KEYS.cart.PREFIX),
      this.cacheService.invalidateByPrefix(CACHE_KEYS.sku.PREFIX),
      this.cacheService.invalidateByPrefix(CACHE_KEYS.product.PREFIX),
      this.cacheService.invalidate(CACHE_KEYS.cart.byUser(userId)),
    ]);
  }

  private buildCreateOrderIdempotencyKey(
    userId: number,
    idempotencyKey: string,
  ) {
    return `order:create:${userId}:${idempotencyKey}`;
  }

  private assertOrderCanBeCancelled(args: {
    orderStatus: OrderStatus;
    paymentMethod: PaymentMethod;
    paymentStatus: PaymentStatus;
  }) {
    if (!canCustomerCancelOrder(args)) {
      throw OrderErrors.NotCancellable();
    }
  }

  private assertOrderLines(lines: PreparedOrderLine[]) {
    if (lines.length === 0) {
      throw OrderErrors.LinesRequired();
    }
  }

  private normalizePreparedLines(lines: PreparedOrderLine[]) {
    return [...lines].sort((left, right) => {
      if (left.sellerId !== right.sellerId) {
        return left.sellerId - right.sellerId;
      }

      return left.skuId - right.skuId;
    });
  }

  private groupLinesBySeller(lines: PreparedOrderLine[]): SellerOrderGroup[] {
    const grouped = new Map<number, PreparedOrderLine[]>();

    for (const line of this.normalizePreparedLines(lines)) {
      if (!grouped.has(line.sellerId)) {
        grouped.set(line.sellerId, []);
      }

      grouped.get(line.sellerId)?.push(line);
    }

    return Array.from(grouped.entries()).map(([sellerId, groupedLines]) => ({
      sellerId,
      lines: groupedLines,
    }));
  }
}
