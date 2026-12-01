/**
 * Outbox domain event constants.
 *
 * These values are persisted into `OutboxEvent.eventType` / `OutboxEvent.aggregateType`,
 * so using constants reduces the risk of typos across modules.
 */
export const OUTBOX_AGGREGATE_TYPE = {
  PAYMENT: 'Payment',
  ORDER: 'Order',
} as const;

export const OUTBOX_EVENT_TYPE = {
  PAYMENT_SUCCEEDED: 'PaymentSucceeded',
  PAYMENT_CANCELLED: 'PaymentCancelled',
  PAYMENT_REQUESTED: 'PaymentRequested',
  ORDER_PAID: 'OrderPaid',
  ORDER_CANCELLED: 'OrderCancelled',
  ORDER_CREATED: 'OrderCreated',
} as const;

export type OutboxAggregateTypeKey = keyof typeof OUTBOX_AGGREGATE_TYPE;
export type OutboxEventTypeKey = keyof typeof OUTBOX_EVENT_TYPE;

