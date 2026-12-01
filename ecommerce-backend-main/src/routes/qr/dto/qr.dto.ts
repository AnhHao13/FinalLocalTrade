import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

const QRCodeTypeEnum = z.enum(['PRODUCT_SKU', 'USER_IDENTITY', 'SHOP', 'ATTENDANCE']);

const GenerateQRCodeSchema = z.object({
  type: QRCodeTypeEnum,
  referenceId: z.union([z.string(), z.number()]),
  expiresAt: z.string().datetime().optional(),
});

const QRCodeParamSchema = z.object({
  code: z.string().min(1),
});

export class GenerateQRCodeDto extends createZodDto(GenerateQRCodeSchema) {}
export class QRCodeParamDto extends createZodDto(QRCodeParamSchema) {}
