import { createZodDto } from 'nestjs-zod';
import z from 'zod';
import {
  CatalogTranslationInputSchema,
  ProductSkuInputSchema,
  ProductVariantAxisSchema,
} from './shared.dto';

export const CreateProductRequestSchema = z
  .object({
    name: z.string().min(1).max(500),
    slug: z.string().min(1).max(500).optional(),
    basePrice: z.number().nonnegative(),
    virtualPrice: z.number().nonnegative(),
    brandId: z.number().int().positive(),
    images: z.array(z.string().url()).min(1),
    variants: z.array(ProductVariantAxisSchema).optional().default([]),
    categoryIds: z.array(z.number().int().positive()).optional().default([]),
    translations: z.array(CatalogTranslationInputSchema).optional().default([]),
    skus: z.array(ProductSkuInputSchema).min(1),
  })
  .strict();

export const UpdateProductRequestSchema = CreateProductRequestSchema.partial();

export const ProductParamsSchema = z
  .object({
    productId: z.coerce.number().int().positive(),
  })
  .strict();

export class CreateProductRequestDto extends createZodDto(
  CreateProductRequestSchema,
) {}

export class UpdateProductRequestDto extends createZodDto(
  UpdateProductRequestSchema,
) {}

export class ProductParamsDto extends createZodDto(ProductParamsSchema) {}

export type CreateProductRequestType = z.infer<
  typeof CreateProductRequestSchema
>;
export type UpdateProductRequestType = z.infer<
  typeof UpdateProductRequestSchema
>;

export const PRODUCT_ALLOWED_FILTER_FIELDS = [
  'name',
  'brandId',
  'basePrice',
  'virtualPrice',
  'createdById',
  'publishedAt',
  'createdAt',
];
export const PRODUCT_ALLOWED_SORT_FIELDS = [
  'id',
  'name',
  'basePrice',
  'virtualPrice',
  'createdAt',
  'updatedAt',
  'publishedAt',
];
