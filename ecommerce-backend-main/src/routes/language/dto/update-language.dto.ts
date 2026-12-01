import z from 'zod';
import { LanguageSchema } from '../language.model';
import { createZodDto } from 'nestjs-zod';

export const UpdateLanguageRequestSchema = LanguageSchema.pick({
  name: true,
}).strict();

export type UpdateLanguageRequestType = z.infer<
  typeof UpdateLanguageRequestSchema
>;

export class UpdateLanguageRequestDto extends createZodDto(
  UpdateLanguageRequestSchema,
) {}
