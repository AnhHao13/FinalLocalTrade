import { z } from 'zod';
import { UserSchema } from 'src/shared/data';
import { RoleBriefSchema } from 'src/routes/role/role.model';

/**
 * User model for admin management responses.
 * Omits password/totpSecret, includes role info.
 */
export const UserManagementSchema = UserSchema.omit({
  password: true,
  totpSecret: true,
}).extend({
  role: RoleBriefSchema,
  roleIds: z.array(z.number().positive()),
  roles: z.array(RoleBriefSchema),
});

export type UserManagementType = z.infer<typeof UserManagementSchema>;
