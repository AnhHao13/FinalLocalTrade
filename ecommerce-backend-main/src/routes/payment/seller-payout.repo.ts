import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/platform';
import { OrderStatus, PayoutStatus } from 'src/shared/foundation';

export interface SellerPayoutDeliveredOrder {
  shopId: number | null;
  totalAmount: number;
}

export interface SellerPayoutPeriodOrder {
  id: number;
  shopId: number | null;
  totalAmount: number;
}

export interface SellerPayoutShopRecord {
  id: number;
  userId: number;
  commissionRate: number;
}

export interface SellerPayoutShopIdRecord {
  shopId: number;
}

@Injectable()
export class SellerPayoutRepository {
  constructor(private readonly prismaService: PrismaService) {}

  findDeliveredOrder(
    orderId: number,
  ): Promise<SellerPayoutDeliveredOrder | null> {
    return this.prismaService.order.findFirst({
      where: { id: orderId, status: OrderStatus.DELIVERED },
      select: {
        shopId: true,
        totalAmount: true,
      },
    });
  }

  findAdminCommissionByOrderId(orderId: number) {
    return this.prismaService.adminCommission.findFirst({
      where: { orderId },
    });
  }

  createAdminCommission(orderId: number, amount: number, rate: number) {
    return this.prismaService.adminCommission.create({
      data: {
        orderId,
        amount,
        rate,
        status: 'PENDING',
      },
    });
  }

  findDeliveredOrdersForPeriod(
    periodStart: Date,
    periodEnd: Date,
  ): Promise<SellerPayoutPeriodOrder[]> {
    return this.prismaService.order.findMany({
      where: {
        status: OrderStatus.DELIVERED,
        deliveredAt: { gte: periodStart, lt: periodEnd },
        shopId: { not: null },
        deletedAt: null,
      },
      select: {
        id: true,
        shopId: true,
        totalAmount: true,
      },
    });
  }

  findShopsByOwnerIds(ownerIds: number[]): Promise<SellerPayoutShopRecord[]> {
    if (ownerIds.length === 0) {
      return Promise.resolve<SellerPayoutShopRecord[]>([]);
    }

    return this.prismaService.shop.findMany({
      where: { userId: { in: ownerIds } },
      select: {
        id: true,
        userId: true,
        commissionRate: true,
      },
    });
  }

  findShopByOwnerId(ownerId: number): Promise<SellerPayoutShopRecord | null> {
    return this.prismaService.shop.findUnique({
      where: { userId: ownerId },
      select: {
        id: true,
        userId: true,
        commissionRate: true,
      },
    });
  }

  createSellerPayout(data: {
    shopId: number;
    amount: number;
    commissionDeducted: number;
    netAmount: number;
    periodStart: Date;
    periodEnd: Date;
  }) {
    return this.prismaService.sellerPayout.create({
      data: {
        ...data,
        status: PayoutStatus.PENDING,
      },
    });
  }

  findExistingPayoutShopIdsForPeriod(
    periodStart: Date,
    periodEnd: Date,
  ): Promise<SellerPayoutShopIdRecord[]> {
    return this.prismaService.sellerPayout.findMany({
      where: {
        periodStart,
        periodEnd,
      },
      select: {
        shopId: true,
      },
    });
  }

  markPayoutPaid(
    payoutId: number,
    referenceNumber: string,
    processedById: number,
  ) {
    return this.prismaService.sellerPayout.update({
      where: { id: payoutId },
      data: {
        status: PayoutStatus.PAID,
        paidAt: new Date(),
        referenceNumber,
        processedById,
      },
    });
  }

  findPayouts(filters: { shopId?: number; status?: PayoutStatus }) {
    return this.prismaService.sellerPayout.findMany({
      where: {
        ...(filters.shopId ? { shopId: filters.shopId } : {}),
        ...(filters.status ? { status: filters.status } : {}),
      },
      include: {
        shop: { select: { id: true, name: true } },
        processedBy: { select: { id: true, name: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }
}
