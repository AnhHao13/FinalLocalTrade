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
