import { createZodDto } from 'nestjs-zod';
import z from 'zod';
import { phoneSchema } from 'src/shared/foundation';
import { AuthSuccessResponseSchema } from '../auth.model';

// ──────────────────────────────────────────────
// Phone Send OTP
// ──────────────────────────────────────────────

export const PhoneSendOTPRequestSchema = z
  .object({
    phoneNumber: phoneSchema,
  })
  .strict();

export type PhoneSendOTPRequestType = z.infer<typeof PhoneSendOTPRequestSchema>;
export class PhoneSendOTPRequestDto extends createZodDto(
  PhoneSendOTPRequestSchema,
) {}

// ──────────────────────────────────────────────
// Phone Login (verify OTP)
// ──────────────────────────────────────────────

export const PhoneLoginRequestSchema = z
  .object({
    phoneNumber: phoneSchema,
    code: z.string().length(6),
  })
  .strict();

export const PhoneLoginResponseSchema = AuthSuccessResponseSchema;

export type PhoneLoginRequestType = z.infer<typeof PhoneLoginRequestSchema>;
export type PhoneLoginResponseType = z.infer<typeof PhoneLoginResponseSchema>;

export class PhoneLoginRequestDto extends createZodDto(
  PhoneLoginRequestSchema,
) {}
export class PhoneLoginResponseDto extends createZodDto(
  PhoneLoginResponseSchema,
) {}
