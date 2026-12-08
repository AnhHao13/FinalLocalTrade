import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

import { PaymentMethod, PaymentStatus, RoleName } from 'src/shared/foundation';
import { CACHE_KEYS } from 'src/shared/foundation';
import { PAYMENT_MESSAGES } from './payment.constant';
import { extractPaymentCode, isSameMoneyAmount } from './payment.helper';
import { CacheService, PrismaService } from 'src/shared/platform';
import type { AccessTokenPayload } from 'src/shared/foundation';

import { NotificationGateway } from '../notification/notification.gateway';
import { canAcceptBankTransferWebhook } from '../order/order.policy';
import { BankTransferWebhookRequestType } from './dto';
import { PaymentErrors } from './payment.exception';
import { PaymentRepository } from './payment.repo';

@Injectable()
export class PaymentService {
  private readonly logger = new Logger(PaymentService.name);

  constructor(
    private readonly paymentRepository: PaymentRepository,
    private readonly prismaService: PrismaService,
    private readonly cacheService: CacheService,
    private readonly notificationGateway: NotificationGateway,
  ) {}

  async getPaymentByCode(paymentCode: string, actor: AccessTokenPayload) {
    const payment = await this.paymentRepository.findPaymentByCode(paymentCode);
    if (!payment) {
      throw PaymentErrors.NotFound();
    }

    const isAdmin =
      actor.roleName === RoleName.Admin ||
      actor.roleNames.includes(RoleName.Admin);

    const isOwner = payment.orders.some(
      (order) => order.userId === actor.userId,
    );

    if (!isAdmin && !isOwner) {
      throw PaymentErrors.Forbidden();
    }

    return payment;
  }

  async handleBankTransferWebhook(data: BankTransferWebhookRequestType) {
    const paymentCode = this.resolvePaymentCode(data);
    await this.recordBankTransferTransaction(data, paymentCode);

    if (!paymentCode) return { matched: false };

    const payment = await this.paymentRepository.findPaymentByCode(paymentCode);
    if (!payment) return { matched: false, paymentCode };

    if (payment.status === PaymentStatus.SUCCESS) {
      return { matched: true, payment, alreadyProcessed: true };
    }

    if (!this.canAcceptWebhookForPayment(payment)) {
      return { matched: true, payment, ignored: true };
    }

    if (!this.isWebhookAmountMatched(data.amount, payment.amount)) {
      this.logger.warn(
        `Ignoring bank transfer webhook for payment ${payment.code}: amount mismatch ${data.amount} !== ${payment.amount}`,
      );
      return {
        matched: true,
        paymentCode,
        ignored: true,
        reason: PAYMENT_MESSAGES.PAYMENT_AMOUNT_MISMATCH,
      };
    }

    const updated = await this.paymentRepository.markPaymentSuccessWithOrders(
      payment.id,
      data.referenceNumber ?? payment.referenceNumber,
    );
    if (!updated) return { matched: true, paymentCode, ignored: true };

    this.emitPaymentSuccessNotifications(updated);
    await this.invalidatePaymentCache(
      updated.orders.map((order) => order.userId),
    );

    return { matched: true, payment: updated };
  }

  private resolvePaymentCode(
    data: BankTransferWebhookRequestType,
  ): string | undefined {
    return data.paymentCode ?? this.extractPaymentCode(data);
  }

  private async recordBankTransferTransaction(
    data: BankTransferWebhookRequestType,
    paymentCode: string | undefined,
  ) {
    await this.paymentRepository.createTransactionRecord({
      ...data,
      paymentCode,
    });
  }

  private canAcceptWebhookForPayment(payment: {
    method: PaymentMethod;
    status: PaymentStatus;
  }) {
    return canAcceptBankTransferWebhook({
      paymentMethod: payment.method,
      paymentStatus: payment.status,
    });
  }

  private isWebhookAmountMatched(webhookAmount: number, paymentAmount: number) {
    return isSameMoneyAmount(webhookAmount, paymentAmount);
  }

  private emitPaymentSuccessNotifications(updated: {
    id: number;
    code: string | null;
    amount: number;
    orders: Array<{ id: number; userId: number | null }>;
  }) {
    for (const order of updated.orders) {
      if (!order.userId) continue;

      this.notificationGateway.emitToUser(order.userId, 'payment.success', {
        paymentId: updated.id,
        paymentCode: updated.code,
        orderId: order.id,
        amount: updated.amount,
      });
    }
  }

  @Cron(CronExpression.EVERY_HOUR)
  async expirePendingPayments() {
    const payments = await this.paymentRepository.findExpiredPendingPayments();

    for (const payment of payments) {
      try {
        await this.cancelExpiredPayment(
          payment.id,
          PAYMENT_MESSAGES.PAYMENT_EXPIRED,
        );
      } catch (error) {
        this.logger.error(
          `Failed to expire payment ${payment.id}`,
          error instanceof Error ? error.stack : String(error),
        );
      }
    }
  }

  async cancelExpiredPayment(paymentId: number, reason: string) {
    const payment = await this.prismaService.payment.findFirst({
      where: { id: paymentId, status: PaymentStatus.PENDING },
      include: {
        orders: {
          include: {
            items: true,
          },
        },
      },
    });

    if (!payment) {
      return null;
    }

    await this.paymentRepository.cancelPaymentAndOrders(
      paymentId,
      payment.orders,
      reason,
      payment.method,
    );

    await this.invalidatePaymentCache(
      payment.orders.map((order) => order.userId),
    );
    return paymentId;
  }

  private extractPaymentCode(data: BankTransferWebhookRequestType) {
    return extractPaymentCode(
      `${data.transactionContent ?? ''} ${data.body ?? ''}`,
    );
  }

  private async invalidatePaymentCache(userIds: number[]) {
    await Promise.all([
      this.cacheService.invalidateByPrefix(CACHE_KEYS.order.PREFIX),
      this.cacheService.invalidateByPrefix(CACHE_KEYS.sku.PREFIX),
      this.cacheService.invalidateByPrefix(CACHE_KEYS.product.PREFIX),
      ...Array.from(new Set(userIds))
        .filter((userId): userId is number => Boolean(userId))
        .map((userId) =>
          this.cacheService.invalidate(CACHE_KEYS.order.byUser(userId, 1, 10)),
        ),
    ]);
  }
}
