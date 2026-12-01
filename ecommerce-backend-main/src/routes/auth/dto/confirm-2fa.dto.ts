import { createZodDto } from 'nestjs-zod';
import z from 'zod';

export const Confirm2FARequestSchema = z
  .object({
    totpCode: z.string().length(6),
  })
  .strict();

export type Confirm2FARequestType = z.infer<typeof Confirm2FARequestSchema>;

export class Confirm2FARequestDto extends createZodDto(
  Confirm2FARequestSchema,
) {}
