import { createZodDto } from 'nestjs-zod';
import z from 'zod';

export const BankTransferWebhookRequestSchema = z
  .object({
    paymentCode: z.string().min(3).max(100).optional(),
    amount: z.coerce.number().positive(),
    gateway: z.string().min(2).max(100),
    referenceNumber: z.string().max(255).optional(),
    accountNumber: z.string().max(100).optional(),
    transactionContent: z.string().max(5000).optional(),
    body: z.string().max(10000).optional(),
    providerEventId: z.string().max(120).optional(),
  })
  .strict();

export const PaymentCodeParamsSchema = z
  .object({
    paymentCode: z.string().min(3).max(100),
  })
  .strict();

export class BankTransferWebhookRequestDto extends createZodDto(
  BankTransferWebhookRequestSchema,
) {}

export class PaymentCodeParamsDto extends createZodDto(
  PaymentCodeParamsSchema,
) {}

export type BankTransferWebhookRequestType = z.infer<
  typeof BankTransferWebhookRequestSchema
>;

export class SePayWebhookDto extends createZodDto(
  z.object({
    id: z.number().int().positive(),
    transferType: z.enum(['in', 'out']),
    transferAmount: z.number().int().positive(),
    accountNumber: z.string().min(1).max(100),
    subAccount: z.string().max(100).nullish(),
    referenceCode: z.string().max(255).optional(),
    content: z.string().max(5000),
    code: z.string().max(100).nullish(),
  }),
) {}
