import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { UserManagementSchema } from '../user.model';
import { createPaginatedResponseSchema } from 'src/shared/http';

/** Allowed filter fields for user list */
export const USER_ALLOWED_FILTER_FIELDS = [
  'name',
  'email',
  'phoneNumber',
  'status',
  'roleId',
];

/** Allowed sort fields for user list */
export const USER_ALLOWED_SORT_FIELDS = [
  'id',
  'name',
  'email',
  'status',
  'createdAt',
  'updatedAt',
];

/** Paginated users response */
export const GetUsersResponseSchema =
  createPaginatedResponseSchema(UserManagementSchema);

export type GetUsersResponseType = z.infer<typeof GetUsersResponseSchema>;

export class GetUsersResponseDto extends createZodDto(GetUsersResponseSchema) {}

/** Route params for single user operations */
export const GetUserParamsSchema = z
  .object({
    userId: z.coerce.number(),
  })
  .strict();

export type GetUserParamsType = z.infer<typeof GetUserParamsSchema>;

export class GetUserParamsDto extends createZodDto(GetUserParamsSchema) {}

/** User detail response */
export const GetUserDetailResponseSchema = UserManagementSchema;

export type GetUserDetailResponseType = z.infer<
  typeof GetUserDetailResponseSchema
>;

export class GetUserDetailResponseDto extends createZodDto(
  GetUserDetailResponseSchema,
) {}
