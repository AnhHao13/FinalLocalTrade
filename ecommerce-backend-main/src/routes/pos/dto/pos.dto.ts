import { createZodDto } from 'nestjs-zod';
import z from 'zod';

import { PaymentMethod } from 'src/shared/foundation';

export const CreatePosTabRequestSchema = z
  .object({
    shopId: z.coerce.number().int().positive(),
    name: z.string().min(1).max(255),
    customerId: z.coerce.number().int().positive().optional(),
    note: z.string().max(1000).optional(),
  })
  .strict();

export const UpsertPosTabItemRequestSchema = z
  .object({
    skuId: z.coerce.number().int().positive(),
    quantity: z.coerce.number().int().positive(),
    note: z.string().max(500).optional(),
  })
  .strict();

export const CheckoutPosTabRequestSchema = z
  .object({
    idempotencyKey: z.string().min(8).max(120),
    customerId: z.coerce.number().int().positive().optional(),
    paymentMethod: z.enum([
      PaymentMethod.BANK_TRANSFER,
      PaymentMethod.COD,
      PaymentMethod.STORE_CASH,
    ]),
    note: z.string().max(1000).optional(),
  })
  .strict();

export const PosTabParamsSchema = z
  .object({
    tabId: z.coerce.number().int().positive(),
  })
  .strict();

export const PosTabItemParamsSchema = z
  .object({
    tabId: z.coerce.number().int().positive(),
    skuId: z.coerce.number().int().positive(),
  })
  .strict();

export class CreatePosTabRequestDto extends createZodDto(
  CreatePosTabRequestSchema,
) {}
export class UpsertPosTabItemRequestDto extends createZodDto(
  UpsertPosTabItemRequestSchema,
) {}
export class CheckoutPosTabRequestDto extends createZodDto(
  CheckoutPosTabRequestSchema,
) {}
export class PosTabParamsDto extends createZodDto(PosTabParamsSchema) {}
export class PosTabItemParamsDto extends createZodDto(PosTabItemParamsSchema) {}

export type CreatePosTabRequestType = z.infer<typeof CreatePosTabRequestSchema>;
export type UpsertPosTabItemRequestType = z.infer<
  typeof UpsertPosTabItemRequestSchema
>;
export type CheckoutPosTabRequestType = z.infer<
  typeof CheckoutPosTabRequestSchema
>;
