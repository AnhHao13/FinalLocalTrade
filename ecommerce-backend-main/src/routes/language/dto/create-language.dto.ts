import z from 'zod';
import { LanguageSchema } from '../language.model';
import { createZodDto } from 'nestjs-zod';

export const CreateLanguageRequestSchema = LanguageSchema.pick({
  id: true,
  name: true,
}).strict();

export type CreateLanguageRequestType = z.infer<
  typeof CreateLanguageRequestSchema
>;

export class CreateLanguageRequestDto extends createZodDto(
  CreateLanguageRequestSchema,
) {}
