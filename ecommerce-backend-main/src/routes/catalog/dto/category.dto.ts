import { createZodDto } from 'nestjs-zod';
import z from 'zod';
import { CatalogTranslationInputSchema } from './shared.dto';

export const CreateCategoryRequestSchema = z
  .object({
    name: z.string().min(1).max(500),
    logo: z.string().url().optional(),
    parentCategoryId: z.coerce.number().int().positive().optional(),
    translations: z.array(CatalogTranslationInputSchema).optional().default([]),
  })
  .strict();

export const UpdateCategoryRequestSchema = CreateCategoryRequestSchema.partial();

export const CategoryParamsSchema = z
  .object({
    categoryId: z.coerce.number().int().positive(),
  })
  .strict();

export class CreateCategoryRequestDto extends createZodDto(
  CreateCategoryRequestSchema,
) {}

export class UpdateCategoryRequestDto extends createZodDto(
  UpdateCategoryRequestSchema,
) {}

export class CategoryParamsDto extends createZodDto(CategoryParamsSchema) {}

export type CreateCategoryRequestType = z.infer<
  typeof CreateCategoryRequestSchema
>;
export type UpdateCategoryRequestType = z.infer<
  typeof UpdateCategoryRequestSchema
>;

export const CATEGORY_ALLOWED_FILTER_FIELDS = [
  'name',
  'parentCategoryId',
  'createdAt',
];
export const CATEGORY_ALLOWED_SORT_FIELDS = [
  'id',
  'name',
  'createdAt',
  'updatedAt',
];
