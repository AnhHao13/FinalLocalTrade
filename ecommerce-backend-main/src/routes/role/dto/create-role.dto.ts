import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { RoleSchema } from '../role.model';

export const CreateRoleRequestSchema = RoleSchema.pick({
  name: true,
  description: true,
}).strict();

export type CreateRoleRequestType = z.infer<typeof CreateRoleRequestSchema>;

export class CreateRoleRequestDto extends createZodDto(
  CreateRoleRequestSchema,
) {}
