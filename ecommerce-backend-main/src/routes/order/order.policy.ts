import {
  OrderChannel,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from 'src/shared/foundation';

export const canCustomerCancelOrder = (args: {
  orderStatus: OrderStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
}) => {
  if (args.orderStatus === OrderStatus.PENDING_PAYMENT) {
    return true;
  }

  return (
    args.orderStatus === OrderStatus.PENDING_PICKUP &&
    args.paymentMethod === PaymentMethod.COD &&
    args.paymentStatus !== PaymentStatus.SUCCESS
  );
};

export const resolveInitialOrderLifecycle = (
  channel: OrderChannel,
  paymentMethod: PaymentMethod,
  now = new Date(),
) => {
  if (paymentMethod === PaymentMethod.STORE_CASH && channel === OrderChannel.POS) {
    return {
      status: OrderStatus.DELIVERED,
      confirmedAt: now,
      deliveredAt: now,
    };
  }

  if (paymentMethod === PaymentMethod.COD) {
    return {
      status: OrderStatus.PENDING_PICKUP,
      confirmedAt: null,
      deliveredAt: null,
    };
  }

  return {
    status: OrderStatus.PENDING_PAYMENT,
    confirmedAt: null,
    deliveredAt: null,
  };
};

export const resolveOrderStatusAfterPaymentSuccess = (
  currentStatus: OrderStatus,
) =>
  currentStatus === OrderStatus.PENDING_PAYMENT
    ? OrderStatus.PENDING_PICKUP
    : currentStatus;

export const shouldReserveInventoryForPayment = (
  paymentMethod: PaymentMethod,
) => paymentMethod === PaymentMethod.BANK_TRANSFER;

export const isImmediateSuccessfulPayment = (
  channel: OrderChannel,
  paymentMethod: PaymentMethod,
) => paymentMethod === PaymentMethod.STORE_CASH && channel === OrderChannel.POS;

export const canAcceptBankTransferWebhook = (args: {
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
}) =>
  args.paymentMethod === PaymentMethod.BANK_TRANSFER &&
  args.paymentStatus === PaymentStatus.PENDING;
