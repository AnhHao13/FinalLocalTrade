import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { RoleSchema } from '../role.model';

export const UpdateRoleRequestSchema = RoleSchema.pick({
  name: true,
  description: true,
  isActive: true,
})
  .partial()
  .strict();

export type UpdateRoleRequestType = z.infer<typeof UpdateRoleRequestSchema>;

export class UpdateRoleRequestDto extends createZodDto(
  UpdateRoleRequestSchema,
) {}

/** Schema for assigning permissions to a role (replaces existing set) */
export const AssignPermissionsRequestSchema = z
  .object({
    permissionIds: z.array(z.number().positive()).min(1),
  })
  .strict();

export type AssignPermissionsRequestType = z.infer<
  typeof AssignPermissionsRequestSchema
>;

export class AssignPermissionsRequestDto extends createZodDto(
  AssignPermissionsRequestSchema,
) {}
