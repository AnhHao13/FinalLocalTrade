import { createZodDto } from 'nestjs-zod';
import { emailSchema } from 'src/shared/foundation';
import { AuthSuccessResponseSchema } from '../auth.model';
import z from 'zod';

export const LoginRequestSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1),
    totpCode: z.string().length(6).optional(),
    code: z.string().length(6).optional(),
  })
  .strict()
  .superRefine(({ totpCode, code }, ctx) => {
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

export const LoginResponseSchema = AuthSuccessResponseSchema;

export type LoginRequestType = z.infer<typeof LoginRequestSchema>;
export type LoginResponseType = z.infer<typeof LoginResponseSchema>;

export class LoginRequestDto extends createZodDto(LoginRequestSchema) {}
export class LoginResponseDto extends createZodDto(LoginResponseSchema) {}
