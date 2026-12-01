import z from 'zod';
import { createZodDto } from 'nestjs-zod';

export const GoogleUserSchema = z.object({
  email: z.string().email(),
  name: z.string(),
  avatar: z.string().nullable(),
  googleId: z.string(),
  userAgent: z.string(),
  ip: z.string(),
});

export type GoogleUserType = z.infer<typeof GoogleUserSchema>;

export class GoogleUserDto extends createZodDto(GoogleUserSchema) {}
