import { createZodDto } from 'nestjs-zod';
import z from 'zod';

export const LogoutRequestSchema = z
  .object({
    refreshToken: z.string(),
  })
  .strict();

export type LogoutRequestType = z.infer<typeof LogoutRequestSchema>;

export class LogoutRequestDto extends createZodDto(LogoutRequestSchema) {}
