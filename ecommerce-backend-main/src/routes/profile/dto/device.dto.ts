import z from 'zod';
import { createZodDto } from 'nestjs-zod';

/** Device item for profile device listing */
export const DeviceBriefSchema = z.object({
  id: z.number(),
  userAgent: z.string(),
  ip: z.string(),
  lastActive: z.coerce.date(),
  createdAt: z.coerce.date(),
  isActive: z.boolean(),
});

export type DeviceBriefType = z.infer<typeof DeviceBriefSchema>;

/** Response: list of devices */
export const DevicesResponseSchema = z.array(DeviceBriefSchema);
export type DevicesResponseType = z.infer<typeof DevicesResponseSchema>;

export class DevicesResponseDto extends createZodDto(DevicesResponseSchema) {}
