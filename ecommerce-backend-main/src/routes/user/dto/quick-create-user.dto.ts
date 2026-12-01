import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { phoneSchema } from 'src/shared/foundation';

/**
 * POS quick-create user — minimal customer creation for sellers.
 * Only requires name + phone. Password is auto-generated.
 * Used for in-store POS where customers provide minimal info.
 */
export const QuickCreateUserRequestSchema = z
  .object({
    name: z.string().min(1).max(100).trim(),
    phoneNumber: phoneSchema,
    dateOfBirth: z.coerce.date().optional(),
  })
  .strict();

export type QuickCreateUserRequestType = z.infer<
  typeof QuickCreateUserRequestSchema
>;

export class QuickCreateUserRequestDto extends createZodDto(
  QuickCreateUserRequestSchema,
) {}
