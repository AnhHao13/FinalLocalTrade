import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { zodSanitize } from 'src/shared/foundation';

/** Request OTP to change phone number */
export const SendPhoneOTPRequestSchema = z
  .object({
    phoneNumber: zodSanitize.phone(),
  })
  .strict();

export type SendPhoneOTPRequestType = z.infer<typeof SendPhoneOTPRequestSchema>;
export class SendPhoneOTPRequestDto extends createZodDto(
  SendPhoneOTPRequestSchema,
) {}

/** Verify OTP and confirm phone number change */
export const VerifyPhoneOTPRequestSchema = z
  .object({
    code: z.string().length(6),
  })
  .strict();

export type VerifyPhoneOTPRequestType = z.infer<
  typeof VerifyPhoneOTPRequestSchema
>;
export class VerifyPhoneOTPRequestDto extends createZodDto(
  VerifyPhoneOTPRequestSchema,
) {}
