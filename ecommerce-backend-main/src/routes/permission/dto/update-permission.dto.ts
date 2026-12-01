import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { CreatePermissionRequestSchema } from './create-permission.dto';

export const UpdatePermissionRequestSchema =
  CreatePermissionRequestSchema.extend({
    description: z.string().optional(),
  }).partial();

export type UpdatePermissionRequestType = z.infer<
  typeof UpdatePermissionRequestSchema
>;

export class UpdatePermissionRequestDto extends createZodDto(
  UpdatePermissionRequestSchema,
) {}
