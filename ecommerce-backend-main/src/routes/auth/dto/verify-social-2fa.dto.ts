import { createZodDto } from 'nestjs-zod';
import z from 'zod';

export const VerifySocial2FARequestSchema = z
  .object({
    twoFactorToken: z.string().uuid(),
    totpCode: z.string().length(6),
  })
  .strict();

export type VerifySocial2FARequestType = z.infer<
  typeof VerifySocial2FARequestSchema
>;

export class VerifySocial2FARequestDto extends createZodDto(
  VerifySocial2FARequestSchema,
) {}
