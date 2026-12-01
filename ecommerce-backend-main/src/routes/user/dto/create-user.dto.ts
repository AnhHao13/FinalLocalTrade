import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { emailSchema, phoneSchema, passwordSchema } from 'src/shared/foundation';

/**
 * Admin create user — requires email, name, primary roleId.
 * Phone is optional. Avatar is not accepted (admin sets later if needed).
 * Password is optional: if omitted, the service auto-generates one
 * and sends credentials via email (or SMS if phone provided).
 * If password is provided, confirmPassword must match.
 */
export const CreateUserRequestSchema = z
  .object({
    email: emailSchema,
    name: z.string().min(1).max(100),
    phoneNumber: phoneSchema.optional(),
    password: passwordSchema.optional(),
    confirmPassword: z.string().optional(),
    roleId: z.number().positive(),
    roleIds: z.array(z.number().positive()).min(1).optional(),
  })
  .strict()
  .refine(
    (data) => {
      // If password provided, confirmPassword must match
      if (data.password !== undefined) {
        return data.password === data.confirmPassword;
      }
      return true;
    },
    {
      message: 'Validation.PasswordMismatch',
      path: ['confirmPassword'],
    },
  );

export type CreateUserRequestType = z.infer<typeof CreateUserRequestSchema>;

export class CreateUserRequestDto extends createZodDto(
  CreateUserRequestSchema,
) {}
