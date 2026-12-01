import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { RoleSchema, RoleWithPermissionsSchema } from '../role.model';
import { createPaginatedResponseSchema } from 'src/shared/http';

/** Allowed filter fields for role list */
export const ROLE_ALLOWED_FILTER_FIELDS = ['name', 'isActive'];

/** Allowed sort fields for role list */
export const ROLE_ALLOWED_SORT_FIELDS = [
  'id',
  'name',
  'isActive',
  'createdAt',
  'updatedAt',
];

/** Paginated roles response */
export const GetRolesResponseSchema = createPaginatedResponseSchema(RoleSchema);

export type GetRolesResponseType = z.infer<typeof GetRolesResponseSchema>;

export class GetRolesResponseDto extends createZodDto(GetRolesResponseSchema) {}

/** Route params for single role operations */
export const GetRoleParamsSchema = z
  .object({
    roleId: z.coerce.number(),
  })
  .strict();

export type GetRoleParamsType = z.infer<typeof GetRoleParamsSchema>;

export class GetRoleParamsDto extends createZodDto(GetRoleParamsSchema) {}

/** Role detail response (with permissions) */
export const GetRoleDetailResponseSchema = RoleWithPermissionsSchema;

export type GetRoleDetailResponseType = z.infer<
  typeof GetRoleDetailResponseSchema
>;

export class GetRoleDetailResponseDto extends createZodDto(
  GetRoleDetailResponseSchema,
) {}
