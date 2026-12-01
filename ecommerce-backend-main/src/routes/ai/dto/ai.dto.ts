import { createZodDto } from 'nestjs-zod';
import z from 'zod';

import { AI_DEFAULTS } from '../ai.constant';

export const RecommendProductsRequestSchema = z
  .object({
    productId: z.coerce.number().int().positive().optional(),
    userId: z.coerce.number().int().positive().optional(),
    limit: z.coerce.number()
      .int()
      .min(1)
      .max(AI_DEFAULTS.MAX_RECOMMENDATION_LIMIT)
      .optional()
      .default(AI_DEFAULTS.RECOMMENDATION_LIMIT),
  })
  .strict();

export const GenerateContentRequestSchema = z
  .object({
    type: z.enum(['product', 'blog', 'marketing']),
    title: z.string().max(AI_DEFAULTS.MAX_TITLE_LENGTH).optional(),
    language: z
      .string()
      .min(2)
      .max(AI_DEFAULTS.MAX_LANGUAGE_LENGTH)
      .optional()
      .default('vi'),
    keywords: z
      .array(z.string().min(1).max(AI_DEFAULTS.MAX_KEYWORD_LENGTH))
      .optional()
      .default([]),
    context: z.string().max(AI_DEFAULTS.MAX_CONTEXT_LENGTH).optional(),
  })
  .strict();

export const TranslateContentRequestSchema = z
  .object({
    title: z.string().max(AI_DEFAULTS.MAX_TITLE_LENGTH).optional(),
    content: z.string().min(1).max(AI_DEFAULTS.MAX_CONTENT_LENGTH),
    sourceLanguage: z
      .string()
      .min(2)
      .max(AI_DEFAULTS.MAX_LANGUAGE_LENGTH)
      .optional()
      .default('vi'),
    targetLanguages: z
      .array(z.string().min(2).max(AI_DEFAULTS.MAX_LANGUAGE_LENGTH))
      .min(1)
      .max(AI_DEFAULTS.MAX_TARGET_LANGUAGES),
  })
  .strict();

export const ExtractVariantsFromImagesRequestSchema = z
  .object({
    imageUrls: z.array(z.string().url()).min(1).max(AI_DEFAULTS.MAX_IMAGE_URLS),
    hint: z.string().max(AI_DEFAULTS.MAX_HINT_LENGTH).optional(),
  })
  .strict();

export class RecommendProductsRequestDto extends createZodDto(
  RecommendProductsRequestSchema,
) {}

export class GenerateContentRequestDto extends createZodDto(
  GenerateContentRequestSchema,
) {}

export class TranslateContentRequestDto extends createZodDto(
  TranslateContentRequestSchema,
) {}

export class ExtractVariantsFromImagesRequestDto extends createZodDto(
  ExtractVariantsFromImagesRequestSchema,
) {}

export type RecommendProductsRequestType = z.infer<
  typeof RecommendProductsRequestSchema
>;
export type GenerateContentRequestType = z.infer<
  typeof GenerateContentRequestSchema
>;
export type TranslateContentRequestType = z.infer<
  typeof TranslateContentRequestSchema
>;
export type ExtractVariantsFromImagesRequestType = z.infer<
  typeof ExtractVariantsFromImagesRequestSchema
>;
