import z from 'zod';
import { createZodDto } from 'nestjs-zod';

export const FacebookUserSchema = z.object({
  email: z.string().email().nullable(),
  name: z.string(),
  avatar: z.string().nullable(),
  facebookId: z.string(),
  userAgent: z.string(),
  ip: z.string(),
});

export type FacebookUserType = z.infer<typeof FacebookUserSchema>;

export class FacebookUserDto extends createZodDto(FacebookUserSchema) {}
