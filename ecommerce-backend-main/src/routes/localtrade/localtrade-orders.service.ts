import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type { Prisma } from 'generated/prisma/client';
import {
  CACHE_KEYS,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from 'src/shared/foundation';
import { CacheService, PrismaService } from 'src/shared/platform';

import { PaymentGatewayFactory } from '../payment/gateways';
import type { DeliveryStatusDto } from './ocop.dto';
import { OcopService } from './ocop.service';

@Injectable()
export class LocalTradeOrders {
  constructor(
    private readonly db: PrismaService,
    private readonly ocop: OcopService,
    private readonly cache: CacheService,
    private readonly gateways: PaymentGatewayFactory,
  ) {}

  private async salesScope(userId: number): Promise<Prisma.OrderWhereInput> {
    const actor = await this.ocop.actor(userId);
    if (!actor.admin && !actor.seller) throw new ForbiddenException();
    return {
      deletedAt: null,
      channel: 'ONLINE',
      ...(actor.admin ? {} : { shopId: userId }),
    };
  }

  async sellerOrders(userId: number) {
    return this.db.order.findMany({
      where: await this.salesScope(userId),
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        orderNumber: true,
        status: true,
        totalAmount: true,
        receiver: true,
        subtotal: true,
        shippingFee: true,
        discountAmount: true,
        note: true,
        confirmedAt: true,
        shippedAt: true,
        deliveredAt: true,
        cancelledAt: true,
        createdAt: true,
        user: { select: { name: true, email: true } },
        items: {
          select: {
            id: true,
            productId: true,
            productName: true,
            image: true,
            quantity: true,
            skuPrice: true,
          },
        },
        payment: { select: { status: true, method: true } },
      },
    });
  }

  async updateDelivery(
    userId: number,
    orderId: number,
    action: DeliveryStatusDto['action'],
  ) {
    const scope = await this.salesScope(userId);
    const now = new Date();
    const transitions = {
      confirm: {
        where: { status: OrderStatus.PENDING_PICKUP, confirmedAt: null },
        data: { confirmedAt: now },
      },
      ship: {
        where: {
          status: OrderStatus.PENDING_PICKUP,
          confirmedAt: { not: null },
        },
        data: { status: OrderStatus.PENDING_DELIVERY, shippedAt: now },
      },
      deliver: {
        where: { status: OrderStatus.PENDING_DELIVERY },
        data: { status: OrderStatus.DELIVERED, deliveredAt: now },
      },
    };
    const transition = transitions[action];
    await this.db.$transaction(async (tx) => {
      const changed = await tx.order.updateMany({
        where: { ...scope, id: orderId, ...transition.where },
        data: { ...transition.data, updatedById: userId },
      });
      if (!changed.count)
        throw new ConflictException(
          'Đơn không thuộc gian hàng hoặc trạng thái không cho phép thao tác.',
        );
      if (action === 'deliver') {
        await tx.payment.updateMany({
          where: {
            orders: { some: { id: orderId } },
            method: PaymentMethod.COD,
            status: PaymentStatus.PENDING,
          },
          data: { status: PaymentStatus.SUCCESS, paidAt: now },
        });
      }
    });
    return { orderId, action };
  }

  async statistics(userId: number) {
    const scope = await this.salesScope(userId);
    const [orders, paid, statuses] = await this.db.$transaction([
      this.db.order.count({ where: scope }),
      this.db.order.aggregate({
        where: {
          ...scope,
          status: { notIn: [OrderStatus.CANCELLED, OrderStatus.RETURNED] },
          payment: { status: PaymentStatus.SUCCESS },
        },
        _count: true,
        _sum: { totalAmount: true },
      }),
      this.db.order.groupBy({
        by: ['status'],
        where: scope,
        _count: true,
        orderBy: { status: 'asc' },
      }),
    ]);
    return {
      orders,
      paidOrders: paid._count,
      revenue: paid._sum.totalAmount ?? 0,
      statuses: statuses.map(({ status, _count }) => ({
        status,
        count: _count,
      })),
    };
  }

  async reorder(userId: number, orderId: number) {
    await this.ocop.actor(userId);
    await this.db.$transaction(
      async (tx) => {
        const order = await tx.order.findFirst({
          where: { id: orderId, userId, deletedAt: null },
          select: { items: { select: { skuId: true, quantity: true } } },
        });
        if (!order) throw new NotFoundException('Không tìm thấy đơn hàng.');
        for (const item of order.items) {
          if (!item.skuId)
            throw new ConflictException('Sản phẩm trong đơn cũ đã ngừng bán.');
          const sku = await tx.sKU.findFirst({
            where: {
              id: item.skuId,
              deletedAt: null,
              product: {
                deletedAt: null,
                publishedAt: { not: null },
                ocop: { status: 'VERIFIED' },
              },
            },
            select: { id: true, stock: true },
          });
          if (!sku)
            throw new ConflictException('Sản phẩm trong đơn cũ đã ngừng bán.');
          const current = await tx.cartItem.findFirst({
            where: { userId, skuId: sku.id },
          });
          const quantity = (current?.quantity ?? 0) + item.quantity;
          if (quantity > sku.stock)
            throw new ConflictException(
              'Sản phẩm không đủ tồn kho để đặt lại.',
            );
          if (current) {
            const changed = await tx.cartItem.updateMany({
              where: { id: current.id, quantity: current.quantity },
              data: { quantity },
            });
            if (!changed.count)
              throw new ConflictException(
                'Giỏ hàng đã thay đổi. Vui lòng thử lại.',
              );
          } else {
            await tx.cartItem.create({
              data: { userId, skuId: sku.id, quantity },
            });
          }
        }
      },
      { isolationLevel: 'Serializable' },
    );
    await this.cache.invalidateByPrefix(CACHE_KEYS.cart.PREFIX);
    return { orderId };
  }

  async checkoutDetails(userId: number, orderId: number) {
    await this.ocop.actor(userId);
    const order = await this.db.order.findFirst({
      where: { id: orderId, userId, deletedAt: null },
      select: {
        id: true,
        status: true,
        payment: {
          select: {
            code: true,
            status: true,
            amount: true,
            method: true,
            expiresAt: true,
          },
        },
      },
    });
    if (!order) throw new NotFoundException('Không tìm thấy đơn hàng.');
    const { payment } = order;
    if (
      payment.method !== PaymentMethod.BANK_TRANSFER ||
      payment.status !== PaymentStatus.PENDING ||
      order.status !== OrderStatus.PENDING_PAYMENT
    ) {
      return { ...order, instructions: null };
    }
    if (payment.expiresAt && payment.expiresAt <= new Date()) {
      throw new ConflictException('Yêu cầu thanh toán đã hết hạn.');
    }
    const instructions = await this.gateways.resolve('SEPAY').createPaymentUrl({
      paymentCode: payment.code,
      amount: payment.amount,
      description: `LocalTrade #${order.id}`,
      returnUrl: '',
      ipAddress: '',
    });
    return { ...order, instructions: JSON.parse(instructions) as unknown };
  }
}
