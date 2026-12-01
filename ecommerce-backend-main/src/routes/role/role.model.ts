import { z } from 'zod';
import { PermissionSchema } from 'src/routes/permission/permission.model';

export const RoleSchema = z.object({
  id: z.number(),
  name: z.string().max(500),
  description: z.string(),
  isActive: z.boolean(),
  createdById: z.number().nullable(),
  updatedById: z.number().nullable(),
  deletedAt: z.coerce.date().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type RoleType = z.infer<typeof RoleSchema>;

/** Role with full permission list (for detail / permission checking) */
export const RoleWithPermissionsSchema = RoleSchema.extend({
  permissions: z.array(PermissionSchema),
});

export type RoleWithPermissionsType = z.infer<typeof RoleWithPermissionsSchema>;

/** Lightweight role schema for responses that omit audit fields */
export const RoleBriefSchema = RoleSchema.pick({
  id: true,
  name: true,
  description: true,
  isActive: true,
});

export type RoleBriefType = z.infer<typeof RoleBriefSchema>;
