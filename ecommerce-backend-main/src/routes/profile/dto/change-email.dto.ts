import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { zodSanitize } from 'src/shared/foundation';

/** Request OTP to change email address */
export const SendEmailOTPRequestSchema = z
  .object({
    email: zodSanitize.email(),
  })
  .strict();

export type SendEmailOTPRequestType = z.infer<typeof SendEmailOTPRequestSchema>;
export class SendEmailOTPRequestDto extends createZodDto(
  SendEmailOTPRequestSchema,
) {}

/** Verify OTP and confirm email change */
export const VerifyEmailOTPRequestSchema = z
  .object({
    code: z.string().length(6),
  })
  .strict();

export type VerifyEmailOTPRequestType = z.infer<
  typeof VerifyEmailOTPRequestSchema
>;
export class VerifyEmailOTPRequestDto extends createZodDto(
  VerifyEmailOTPRequestSchema,
) {}
