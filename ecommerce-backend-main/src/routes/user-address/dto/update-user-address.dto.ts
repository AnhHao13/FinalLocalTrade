import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { CreateUserAddressRequestSchema } from './create-user-address.dto';
import { zodSanitize } from 'src/shared/foundation';

/**
 * Update user address — all fields optional (partial update).
 * Nullable DB fields (latitude, longitude, postalCode, note) accept `null`
 * so clients can explicitly clear them via PATCH.
 */
export const UpdateUserAddressRequestSchema =
  CreateUserAddressRequestSchema.partial()
    .extend({
      latitude: z.number().min(-90).max(90).nullable().optional(),
      longitude: z.number().min(-180).max(180).nullable().optional(),
      postalCode: z.string().max(20).nullable().optional(),
      note: zodSanitize.string(500).nullable().optional(),
    })
    .strict();

export type UpdateUserAddressRequestType = z.infer<
  typeof UpdateUserAddressRequestSchema
>;

export class UpdateUserAddressRequestDto extends createZodDto(
  UpdateUserAddressRequestSchema,
) {}
