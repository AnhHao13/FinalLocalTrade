import { createZodDto } from 'nestjs-zod';
import z from 'zod';

import { PaymentMethod } from 'src/shared/foundation';

export const CreateOrderReceiverSchema = z
  .object({
    recipientName: z.string().min(1).max(200),
    phoneNumber: z.string().min(8).max(20),
    detail: z.string().min(1).max(500),
    wardName: z.string().min(1).max(200).optional(),
    districtName: z.string().min(1).max(200).optional(),
    provinceName: z.string().min(1).max(200).optional(),
    countryCode: z.string().min(2).max(10).optional().default('VN'),
    note: z.string().max(500).optional(),
  })
  .strict();

export const CreateOrderRequestSchema = z
  .object({
    idempotencyKey: z.string().min(8).max(120),
    cartItemIds: z.array(z.coerce.number().int().positive()).min(1),
    shippingAddressId: z.coerce.number().int().positive().optional(),
    receiver: CreateOrderReceiverSchema.optional(),
    paymentMethod: z.enum([
      PaymentMethod.BANK_TRANSFER,
      PaymentMethod.COD,
      PaymentMethod.STORE_CASH,
    ]),
    note: z.string().max(1000).optional(),
  })
  .strict();

export const CancelOrderRequestSchema = z
  .object({
    reason: z.string().min(1).max(1000).optional(),
  })
  .strict();

export const OrderParamsSchema = z
  .object({
    orderId: z.coerce.number().int().positive(),
  })
  .strict();

export class CreateOrderRequestDto extends createZodDto(
  CreateOrderRequestSchema,
) {}

export class CancelOrderRequestDto extends createZodDto(
  CancelOrderRequestSchema,
) {}

export class OrderParamsDto extends createZodDto(OrderParamsSchema) {}

export type CreateOrderRequestType = z.infer<typeof CreateOrderRequestSchema>;
export type CreateOrderReceiverType = z.infer<typeof CreateOrderReceiverSchema>;
export type CancelOrderRequestType = z.infer<typeof CancelOrderRequestSchema>;
