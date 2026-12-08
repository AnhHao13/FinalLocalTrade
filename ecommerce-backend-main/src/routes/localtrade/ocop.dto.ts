import { createZodDto } from 'nestjs-zod';
import z from 'zod';

import { SETTING_KEYS } from 'src/shared/platform';

export const OcopProductSchema = z
  .object({
    name: z.string().trim().min(2).max(200),
    description: z.string().trim().min(5).max(5000),
    producer: z.string().trim().min(2).max(200),
    province: z.string().trim().min(2).max(120),
    stars: z.coerce.number().int().min(3).max(5),
    certificate: z.string().trim().min(2).max(120),
    categoryId: z.coerce.number().int().positive(),
    price: z.coerce.number().int().min(1000).max(100000000),
    stock: z.coerce.number().int().min(0).max(1000000),
    image: z
      .url({ protocol: /^https?$/ })
      .max(1000)
      .optional(),
  })
  .strict();

export class OcopProductDto extends createZodDto(OcopProductSchema) {}

export class OcopSearchDto extends createZodDto(
  z.object({
    search: z.string().trim().max(150).optional(),
    province: z.string().trim().max(120).optional(),
    categoryId: z.coerce.number().int().positive().optional(),
    stars: z.coerce.number().int().min(3).max(5).optional(),
    minPrice: z.coerce.number().int().min(0).max(100000000).optional(),
    maxPrice: z.coerce.number().int().min(0).max(100000000).optional(),
    sort: z
      .enum(['newest', 'price-asc', 'price-desc', 'name', 'stars'])
      .default('newest'),
    page: z.coerce.number().int().min(1).max(1000).default(1),
  }),
) {}

export const OcopReviewSchema = z
  .object({
    decision: z.enum(['VERIFIED', 'REJECTED']),
    reason: z.string().trim().min(3).max(1000).optional(),
  })
  .strict()
  .refine(
    ({ decision, reason }) => decision !== 'REJECTED' || Boolean(reason),
    {
      path: ['reason'],
      message: 'Cần lý do từ chối.',
    },
  );

export class OcopReviewDto extends createZodDto(OcopReviewSchema) {}

export class OcopStockDto extends createZodDto(
  z
    .object({
      delta: z
        .number()
        .int()
        .min(-1000000)
        .max(1000000)
        .refine((n) => n !== 0),
    })
    .strict(),
) {}

export class DeliveryStatusDto extends createZodDto(
  z
    .object({
      action: z.enum(['confirm', 'ship', 'deliver']),
    })
    .strict(),
) {}

export class SettingsUpdateDto extends createZodDto(
  z
    .object({
      values: z.partialRecord(
        z.enum(SETTING_KEYS),
        z.string().max(500).nullable(),
      ),
    })
    .strict(),
) {}

export class TestEmailDto extends createZodDto(
  z
    .object({
      to: z.email().max(200),
    })
    .strict(),
) {}
