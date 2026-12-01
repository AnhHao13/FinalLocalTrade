import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { UserAddressSchema } from '../user-address.model';

/** Single address response — omits internal audit fields */
export const UserAddressResponseSchema = UserAddressSchema.omit({
  deletedAt: true,
  deletedById: true,
});

export type UserAddressResponseType = z.infer<typeof UserAddressResponseSchema>;

export class UserAddressResponseDto extends createZodDto(
  UserAddressResponseSchema,
) {}

/** List of addresses response */
export const UserAddressListResponseSchema = z.array(UserAddressResponseSchema);

export type UserAddressListResponseType = z.infer<
  typeof UserAddressListResponseSchema
>;

export class UserAddressListResponseDto extends createZodDto(
  UserAddressListResponseSchema,
) {}

/** Address ID param */
export const UserAddressParamsSchema = z
  .object({
    addressId: z.coerce.number().int().positive(),
  })
  .strict();

export type UserAddressParamsType = z.infer<typeof UserAddressParamsSchema>;

export class UserAddressParamsDto extends createZodDto(
  UserAddressParamsSchema,
) {}
