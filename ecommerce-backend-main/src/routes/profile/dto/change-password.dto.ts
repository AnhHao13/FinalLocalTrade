import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { passwordSchema } from 'src/shared/foundation';

/** Change own password — requires current password verification */
export const ChangePasswordRequestSchema = z
  .object({
    currentPassword: z.string(),
    newPassword: passwordSchema,
    confirmNewPassword: passwordSchema,
  })
  .strict()
  .refine((data) => data.newPassword === data.confirmNewPassword, {
    message: 'Validation.PasswordMismatch',
    path: ['confirmNewPassword'],
  });

export type ChangePasswordRequestType = z.infer<
  typeof ChangePasswordRequestSchema
>;

export class ChangePasswordRequestDto extends createZodDto(
  ChangePasswordRequestSchema,
) {}
