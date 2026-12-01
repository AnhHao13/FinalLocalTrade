import { createZodDto } from 'nestjs-zod';
import z from 'zod';
import { CatalogTranslationInputSchema } from './shared.dto';

export const CreateBrandRequestSchema = z
  .object({
    name: z.string().min(1).max(500),
    logo: z.string().url(),
    translations: z.array(CatalogTranslationInputSchema).optional().default([]),
  })
  .strict();

export const UpdateBrandRequestSchema = CreateBrandRequestSchema.partial();

export const BrandParamsSchema = z
  .object({
    brandId: z.coerce.number().int().positive(),
  })
  .strict();

export class CreateBrandRequestDto extends createZodDto(
  CreateBrandRequestSchema,
) {}

export class UpdateBrandRequestDto extends createZodDto(
  UpdateBrandRequestSchema,
) {}

export class BrandParamsDto extends createZodDto(BrandParamsSchema) {}

export type CreateBrandRequestType = z.infer<typeof CreateBrandRequestSchema>;
export type UpdateBrandRequestType = z.infer<typeof UpdateBrandRequestSchema>;

export const BRAND_ALLOWED_FILTER_FIELDS = ['name', 'createdAt'];
export const BRAND_ALLOWED_SORT_FIELDS = ['id', 'name', 'createdAt', 'updatedAt'];
