import { createZodDto } from 'nestjs-zod';
import { emailSchema, passwordSchema } from 'src/shared/foundation';
import z from 'zod';

export const ForgotPasswordSchema = z
  .object({
    email: emailSchema,
    code: z.string().length(6),
    newPassword: passwordSchema,
    confirmNewPassword: passwordSchema,
  })
  .strict()
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'Validation.PasswordMismatch',
    path: ['confirmNewPassword'],
  });

export type ForgotPasswordType = z.infer<typeof ForgotPasswordSchema>;

export class ForgotPasswordDto extends createZodDto(ForgotPasswordSchema) {}
