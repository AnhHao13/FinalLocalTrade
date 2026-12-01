import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

import { PayoutStatus } from 'src/shared/foundation';
import {
  SellerPayoutRepository,
  type SellerPayoutShopRecord,
} from './seller-payout.repo';

/**
 * Seller Payout Service
 * ─────────────────────
 * Admin triggers payout calculation for a period.
 * Admin commission is automatically recorded when order moves to DELIVERED.
 */
@Injectable()
export class SellerPayoutService {
  private readonly logger = new Logger(SellerPayoutService.name);
  private static readonly DEFAULT_COMMISSION_RATE = 0.05;

  constructor(private readonly sellerPayoutRepo: SellerPayoutRepository) {}

  // ─── Record commission when order is delivered ───────────────────────────

  async recordCommissionForOrder(orderId: number) {
    const order = await this.sellerPayoutRepo.findDeliveredOrder(orderId);

    if (!order?.shopId) {
      return null; // No shop = no commission
    }

    const shop = await this.sellerPayoutRepo.findShopByOwnerId(order.shopId);
    if (!shop) {
      return null;
    }

    const existingCommission =
      await this.sellerPayoutRepo.findAdminCommissionByOrderId(orderId);
    if (existingCommission) return existingCommission;

    const rate =
      shop.commissionRate ?? SellerPayoutService.DEFAULT_COMMISSION_RATE;
    const amount = order.totalAmount * rate;

    return this.sellerPayoutRepo.createAdminCommission(orderId, amount, rate);
  }

  // ─── Calculate and create payout records for a period ────────────────────

  async calculatePayoutsForPeriod(periodStart: Date, periodEnd: Date) {
    const orders = await this.sellerPayoutRepo.findDeliveredOrdersForPeriod(
      periodStart,
      periodEnd,
    );
    const existingPayoutShopIds = new Set(
      (
        await this.sellerPayoutRepo.findExistingPayoutShopIdsForPeriod(
          periodStart,
          periodEnd,
        )
      ).map((payout) => payout.shopId),
    );

    // `Order.shopId` luu owner user id, nen can map sang Shop record mot lan.
    const ownerIds = orders
      .map((order) => order.shopId)
      .filter((ownerId): ownerId is number => ownerId !== null);
    const shops = await this.sellerPayoutRepo.findShopsByOwnerIds(
      Array.from(new Set(ownerIds)),
    );
    const shopByOwnerId = new Map<number, SellerPayoutShopRecord>(
      shops.map((shop) => [shop.userId, shop] as const),
    );

    const shopRevenue = new Map<
      number,
      {
        shopId: number;
        gross: number;
        commission: number;
        commissionRate: number;
      }
    >();

    for (const order of orders) {
      if (!order.shopId) {
        continue;
      }

      const shop = shopByOwnerId.get(order.shopId);
      if (!shop) {
        continue;
      }

      const rate =
        shop.commissionRate ?? SellerPayoutService.DEFAULT_COMMISSION_RATE;
      const existing = shopRevenue.get(order.shopId) ?? {
        shopId: shop.id,
        gross: 0,
        commission: 0,
        commissionRate: rate,
      };
      const commission = order.totalAmount * rate;
      shopRevenue.set(order.shopId, {
        shopId: existing.shopId,
        gross: existing.gross + order.totalAmount,
        commission: existing.commission + commission,
        commissionRate: rate,
      });
    }

    const payouts: { id: number }[] = [];
    let skippedExistingPayoutCount = 0;
    for (const revenue of shopRevenue.values()) {
      if (existingPayoutShopIds.has(revenue.shopId)) {
        skippedExistingPayoutCount += 1;
        continue;
      }

      const netAmount = revenue.gross - revenue.commission;
      const payout = await this.sellerPayoutRepo.createSellerPayout({
        shopId: revenue.shopId,
        amount: revenue.gross,
        commissionDeducted: revenue.commission,
        netAmount,
        periodStart,
        periodEnd,
      });
      payouts.push(payout);
    }

    this.logger.log(
      `Created ${payouts.length} payout records for period ${periodStart.toISOString()} - ${periodEnd.toISOString()}`,
    );
    if (skippedExistingPayoutCount > 0) {
      this.logger.log(
        `Skipped ${skippedExistingPayoutCount} shops that already have payout records for the same period`,
      );
    }

    return payouts;
  }

  // ─── Mark payout as paid ─────────────────────────────────────────────────

  async markPayoutPaid(
    payoutId: number,
    referenceNumber: string,
    processedById: number,
  ) {
    return this.sellerPayoutRepo.markPayoutPaid(
      payoutId,
      referenceNumber,
      processedById,
    );
  }

  // ─── Get payout list for admin ────────────────────────────────────────────

  async getPayouts(shopId?: number, status?: PayoutStatus) {
    return this.sellerPayoutRepo.findPayouts({ shopId, status });
  }

  // ─── Monthly cron: auto-create payouts ───────────────────────────────────

  @Cron(CronExpression.EVERY_1ST_DAY_OF_MONTH_AT_MIDNIGHT)
  async monthlyPayoutCron() {
    const now = new Date();
    const periodEnd = new Date(now.getFullYear(), now.getMonth(), 1); // 1st of current month
    const periodStart = new Date(now.getFullYear(), now.getMonth() - 1, 1); // 1st of last month

    this.logger.log(
      `Running monthly payout calculation for ${periodStart.toISOString()} - ${periodEnd.toISOString()}`,
    );

    await this.calculatePayoutsForPeriod(periodStart, periodEnd);
  }
}
