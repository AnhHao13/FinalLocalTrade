import { createZodDto } from 'nestjs-zod';
import z from 'zod';
import { TypeOfVerificationCode } from 'src/shared/foundation';
import { emailSchema } from 'src/shared/foundation';

/**
 * Email-based OTP request.
 * PHONE_LOGIN is excluded — use POST /auth/phone/send-otp instead.
 */
const EmailOTPTypes = {
  REGISTER: TypeOfVerificationCode.REGISTER,
  FORGOT_PASSWORD: TypeOfVerificationCode.FORGOT_PASSWORD,
  LOGIN: TypeOfVerificationCode.LOGIN,
  DISABLE_2FA: TypeOfVerificationCode.DISABLE_2FA,
} as const;

export const SendOTPRequestSchema = z
  .object({
    email: emailSchema,
    type: z.enum(EmailOTPTypes),
  })
  .strict();

export type SendOTPRequestType = z.infer<typeof SendOTPRequestSchema>;

export class SendOTPRequestDto extends createZodDto(SendOTPRequestSchema) {}
