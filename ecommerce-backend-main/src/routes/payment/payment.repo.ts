import { Injectable } from '@nestjs/common';
import { Prisma } from 'generated/prisma/client';

import {
  OUTBOX_AGGREGATE_TYPE,
  OUTBOX_EVENT_TYPE,
  PaymentMethod,
  PaymentStatus,
  OrderStatus,
} from 'src/shared/foundation';
import { PrismaService } from 'src/shared/platform';
import { resolveOrderStatusAfterPaymentSuccess } from '../order/order.policy';
import { type BankTransferWebhookRequestType } from './dto';

@Injectable()
export class PaymentRepository {
  constructor(private readonly prismaService: PrismaService) {}

  private readonly orderItemsInclude = {
    items: true,
  } as const;

  private readonly paymentOrdersInclude = {
    orders: {
      include: this.orderItemsInclude,
    },
  } as const;

  async findPaymentByCode(paymentCode: string) {
    return this.prismaService.payment.findUnique({
      where: { code: paymentCode },
      include: this.paymentOrdersInclude,
    });
  }

  async findExpiredPendingPayments() {
    return this.prismaService.payment.findMany({
      where: {
        status: PaymentStatus.PENDING,
        method: PaymentMethod.BANK_TRANSFER,
        expiresAt: { lt: new Date() },
      },
      include: this.paymentOrdersInclude,
      take: 100,
      orderBy: { expiresAt: 'asc' },
    });
  }

  async createTransactionRecord(data: BankTransferWebhookRequestType) {
    return this.prismaService.paymentTransaction.create({
      data: {
        gateway: data.gateway,
        amountIn: Math.round(data.amount),
        referenceNumber: data.referenceNumber,
        accountNumber: data.accountNumber,
        transactionContent: data.transactionContent,
        body: data.body,
        code: data.paymentCode,
      },
    });
  }

  async markPaymentSuccessWithOrders(
    paymentId: number,
    newReferenceNumber: string | null,
  ) {
    return this.prismaService.$transaction(async (tx) => {
      const updatedPayment = await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: PaymentStatus.SUCCESS,
          paidAt: new Date(),
          referenceNumber: newReferenceNumber ?? undefined,
          failureReason: null,
        },
        include: this.paymentOrdersInclude,
      });

      for (const order of updatedPayment.orders) {
        await tx.order.update({
          where: { id: order.id },
          data: {
            status: resolveOrderStatusAfterPaymentSuccess(order.status),
            confirmedAt: new Date(),
          },
        });
      }

      await tx.outboxEvent.createMany({
        data: updatedPayment.orders.flatMap((order) => [
          {
            aggregateType: OUTBOX_AGGREGATE_TYPE.PAYMENT,
            aggregateId: String(updatedPayment.id),
            eventType: OUTBOX_EVENT_TYPE.PAYMENT_SUCCEEDED,
            payload: { paymentId: updatedPayment.id, orderId: order.id },
          },
          {
            aggregateType: OUTBOX_AGGREGATE_TYPE.ORDER,
            aggregateId: String(order.id),
            eventType: OUTBOX_EVENT_TYPE.ORDER_PAID,
            payload: { orderId: order.id, paymentId: updatedPayment.id },
          },
        ]),
      });

      return updatedPayment;
    });
  }

  async cancelPaymentAndOrders(
    paymentId: number,
    orders: Array<Prisma.OrderGetPayload<{ include: { items: true } }>>,
    reason: string,
    paymentMethod: PaymentMethod,
  ) {
    return this.prismaService.$transaction(async (tx) => {
      await tx.payment.update({
        where: { id: paymentId },
        data: {
          status: PaymentStatus.CANCELLED,
          cancelledAt: new Date(),
          failureReason: reason,
        },
      });

      for (const order of orders) {
        for (const item of order.items) {
          if (!item.skuId) continue;

          await tx.sKU.update({
            where: { id: item.skuId },
            data: {
              stock: { increment: item.quantity },
              reservedStock:
                paymentMethod === PaymentMethod.BANK_TRANSFER
                  ? { decrement: item.quantity }
                  : undefined,
              version: { increment: 1 },
            },
          });
        }

        await tx.order.update({
          where: { id: order.id },
          data: {
            status: OrderStatus.CANCELLED,
            cancelReason: reason,
            cancelledAt: new Date(),
          },
        });
      }

      await tx.outboxEvent.createMany({
        data: orders.flatMap((order) => [
          {
            aggregateType: OUTBOX_AGGREGATE_TYPE.PAYMENT,
            aggregateId: String(paymentId),
            eventType: OUTBOX_EVENT_TYPE.PAYMENT_CANCELLED,
            payload: { paymentId, orderId: order.id, reason },
          },
          {
            aggregateType: OUTBOX_AGGREGATE_TYPE.ORDER,
            aggregateId: String(order.id),
            eventType: OUTBOX_EVENT_TYPE.ORDER_CANCELLED,
            payload: { orderId: order.id, paymentId, reason },
          },
        ]),
      });
    });
  }
}
