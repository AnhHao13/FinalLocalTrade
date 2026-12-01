import { createZodDto } from 'nestjs-zod';
import z from 'zod';

export const AutocompleteQuerySchema = z
  .object({
    q: z.string().min(1).max(200).trim(),
    location: z.string().max(50).optional(),
    limit: z.coerce.number().int().min(1).max(20).optional(),
  })
  .strict();

export type AutocompleteQueryType = z.infer<typeof AutocompleteQuerySchema>;

export class AutocompleteQueryDto extends createZodDto(
  AutocompleteQuerySchema,
) {}
