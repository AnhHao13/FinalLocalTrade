import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { zodSanitize } from 'src/shared/foundation';
import { AddressType } from 'src/shared/foundation';

/**
 * Create user address request — all address fields required except optional ones.
 * Structured for GiaoHangNhanh API compatibility.
 */
export const CreateUserAddressRequestSchema = z
  .object({
    recipientName: zodSanitize.string(200),
    phoneNumber: zodSanitize.phone(),

    type: z
      .enum([
        AddressType.HOME,
        AddressType.OFFICE,
        AddressType.BILLING,
        AddressType.OTHER,
      ])
      .default(AddressType.HOME),
    isDefault: z.boolean().default(false),

    // GHN-compatible address fields
    provinceId: z.number().int().nonnegative(),
    provinceName: zodSanitize.string(200),
    districtId: z.number().int().nonnegative(),
    districtName: zodSanitize.string(200),
    wardCode: z.string().min(1).max(20),
    wardName: zodSanitize.string(200),
    detail: zodSanitize.string(500),

    // Optional geolocation
    latitude: z.number().min(-90).max(90).optional(),
    longitude: z.number().min(-180).max(180).optional(),

    // Optional postal & country
    postalCode: z.string().max(20).optional(),
    countryCode: z.string().max(10).default('VN'),

    // Delivery notes
    note: zodSanitize.string(500).optional(),
  })
  .strict();

export type CreateUserAddressRequestType = z.infer<
  typeof CreateUserAddressRequestSchema
>;

export class CreateUserAddressRequestDto extends createZodDto(
  CreateUserAddressRequestSchema,
) {}
