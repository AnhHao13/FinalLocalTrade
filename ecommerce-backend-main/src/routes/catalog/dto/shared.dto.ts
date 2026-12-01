import { createZodDto } from 'nestjs-zod';
import z from 'zod';

export const CatalogTranslationInputSchema = z
  .object({
    languageId: z.string().min(2).max(10),
    name: z.string().min(1).max(500),
    description: z.string().max(10000).optional().default(''),
  })
  .strict();

export const ProductVariantAxisSchema = z
  .object({
    name: z.string().min(1).max(100),
    values: z.array(z.string().min(1).max(100)).min(1),
  })
  .strict();

export const ProductSkuInputSchema = z
  .object({
    id: z.coerce.number().int().positive().optional(),
    value: z.string().min(1).max(500).optional(),
    price: z.number().nonnegative(),
    stock: z.number().int().nonnegative(),
    image: z.string().url(),
    barcode: z.string().min(3).max(100).optional(),
  })
  .strict();

export class CatalogTranslationInputDto extends createZodDto(
  CatalogTranslationInputSchema,
) {}

export type CatalogTranslationInputType = z.infer<
  typeof CatalogTranslationInputSchema
>;
export type ProductSkuInputType = z.infer<typeof ProductSkuInputSchema>;
