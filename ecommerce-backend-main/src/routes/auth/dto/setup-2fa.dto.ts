import { createZodDto } from 'nestjs-zod';
import z from 'zod';

export const Setup2FAResponseSchema = z.object({
  secret: z.string(),
  url: z.string(),
});

export type Setup2FAResponseType = z.infer<typeof Setup2FAResponseSchema>;

export class Setup2FAResponseDto extends createZodDto(Setup2FAResponseSchema) {}
