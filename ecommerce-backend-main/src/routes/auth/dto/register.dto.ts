import { createZodDto } from 'nestjs-zod';
import { UserSchema } from 'src/shared/data';
import { emailSchema, passwordSchema, phoneSchema } from 'src/shared/foundation';
import z from 'zod';

export const RegisterRequestSchema = UserSchema.pick({
  name: true,
})
  .extend({
    email: emailSchema,
    password: passwordSchema,
    phoneNumber: phoneSchema.or(z.literal('')).default(''),
    confirmPassword: z.string(),
    code: z.string().length(6),
  })
  .strict()
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Validation.PasswordMismatch',
    path: ['confirmPassword'],
  });

export const RegisterResponseSchema = UserSchema.pick({
  id: true,
  email: true,
  name: true,
  phoneNumber: true,
  avatar: true,
  status: true,
  createdAt: true,
  updatedAt: true,
});

export type RegisterRequestType = z.infer<typeof RegisterRequestSchema>;
export type RegisterResponseType = z.infer<typeof RegisterResponseSchema>;

export class RegisterRequestDto extends createZodDto(RegisterRequestSchema) {}
export class RegisterResponseDto extends createZodDto(RegisterResponseSchema) {}
