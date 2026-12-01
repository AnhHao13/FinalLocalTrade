import { createZodDto } from 'nestjs-zod';
import z from 'zod';

export const Disable2FARequestSchema = z
  .object({
    totpCode: z.string().length(6).optional(),
    code: z.string().length(6).optional(),
  })
  .strict()
  .superRefine(({ totpCode, code }, ctx) => {
    if (!totpCode && !code) {
      ctx.addIssue({
        code: 'custom',
        message: 'Validation.AtLeastOne2FACodeRequired',
        path: ['totpCode'],
      });
    }
    if (totpCode && code) {
      ctx.addIssue({
        code: 'custom',
        message: 'Validation.OnlyOne2FACodeAllowed',
        path: ['totpCode'],
      });
      ctx.addIssue({
        code: 'custom',
        message: 'Validation.OnlyOne2FACodeAllowed',
        path: ['code'],
      });
    }
  });

export type Disable2FARequestType = z.infer<typeof Disable2FARequestSchema>;

export class Disable2FARequestDto extends createZodDto(
  Disable2FARequestSchema,
) {}
