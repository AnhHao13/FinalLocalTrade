import z from 'zod';
import { LanguageSchema, LanguageWithRelationsSchema } from '../language.model';
import { createZodDto } from 'nestjs-zod';

export const GetLanguageDetailRequestSchema = z.object({
  languageId: z.string().max(10),
});

export const GetLanguagesResponseSchema = z.object({
  items: z.array(LanguageSchema),
  total: z.number(),
});

export const LanguageResponseSchema = LanguageSchema;

export const LanguageDetailResponseSchema = LanguageWithRelationsSchema;

// Types and DTOs
export type GetLanguagesResponseType = z.infer<
  typeof GetLanguagesResponseSchema
>;
export class GetLanguagesResponseDto extends createZodDto(
  GetLanguagesResponseSchema,
) {}

export type GetLanguageDetailRequestType = z.infer<
  typeof GetLanguageDetailRequestSchema
>;
export class GetLanguageDetailRequestDto extends createZodDto(
  GetLanguageDetailRequestSchema,
) {}

export type LanguageResponseType = z.infer<typeof LanguageResponseSchema>;
export class LanguageResponseDto extends createZodDto(LanguageResponseSchema) {}

export type LanguageDetailResponseType = z.infer<
  typeof LanguageDetailResponseSchema
>;
export class LanguageDetailResponseDto extends createZodDto(
  LanguageDetailResponseSchema,
) {}
