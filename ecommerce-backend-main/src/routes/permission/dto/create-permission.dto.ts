import z from 'zod';
import { PermissionSchema } from '../permission.model';
import { createZodDto } from 'nestjs-zod';

export const CreatePermissionRequestSchema = PermissionSchema.pick({
  name: true,
  path: true,
  method: true,
}).strict();

export type CreatePermissionRequestType = z.infer<
  typeof CreatePermissionRequestSchema
>;

export class CreatePermissionRequestDto extends createZodDto(
  CreatePermissionRequestSchema,
) {}
