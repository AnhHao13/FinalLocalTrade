import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { PermissionSchema } from '../permission.model';
import { createPaginatedResponseSchema } from 'src/shared/http';

/** Allowed filter fields */
export const PERMISSION_ALLOWED_FILTER_FIELDS = ['name', 'path', 'method'];

/** Allowed sort fields */
export const PERMISSION_ALLOWED_SORT_FIELDS = [
  'id',
  'name',
  'path',
  'method',
  'module',
  'createdAt',
  'updatedAt',
];

export const GetPermissionsResponseSchema =
  createPaginatedResponseSchema(PermissionSchema);

export const GetPermissionParamsSchema = z
  .object({
    permissionId: z.coerce.number(),
  })
  .strict();

export const GetPermissionDetailResponseSchema = PermissionSchema;

export type GetPermissionsResponseType = z.infer<
  typeof GetPermissionsResponseSchema
>;

export class GetPermissionsResponseDto extends createZodDto(
  GetPermissionsResponseSchema,
) {}

export type GetPermissionParamsType = z.infer<typeof GetPermissionParamsSchema>;

export class GetPermissionParamsDto extends createZodDto(
  GetPermissionParamsSchema,
) {}

export type GetPermissionDetailResponseType = z.infer<
  typeof GetPermissionDetailResponseSchema
>;

export class GetPermissionDetailResponseDto extends createZodDto(
  GetPermissionDetailResponseSchema,
) {}
