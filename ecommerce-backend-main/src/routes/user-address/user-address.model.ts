import z from 'zod';
import { AddressType } from 'src/shared/foundation';

/**
 * UserAddress model schema — represents the DB shape.
 * Fields are structured for GiaoHangNhanh (GHN) shipping API compatibility.
 */
export const UserAddressSchema = z.object({
  id: z.number(),
  userId: z.number(),

  // Contact
  recipientName: z.string().min(1).max(200),
  phoneNumber: z.string(),

  // Type & default
  type: z.enum([
    AddressType.HOME,
    AddressType.OFFICE,
    AddressType.BILLING,
    AddressType.OTHER,
  ]),
  isDefault: z.boolean(),

  // GHN-compatible address fields
  provinceId: z.number().int().positive(),
  provinceName: z.string().min(1).max(200),
  districtId: z.number().int().positive(),
  districtName: z.string().min(1).max(200),
  wardCode: z.string().min(1).max(20),
  wardName: z.string().min(1).max(200),
  detail: z.string().min(1).max(500),

  // Geolocation
  latitude: z.number().min(-90).max(90).nullable(),
  longitude: z.number().min(-180).max(180).nullable(),

  // Postal & country
  postalCode: z.string().max(20).nullable(),
  countryCode: z.string().max(10),

  // Verification & notes
  isVerified: z.boolean(),
  note: z.string().max(500).nullable(),

  deletedById: z.number().nullable(),
  deletedAt: z.coerce.date().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type UserAddressType = z.infer<typeof UserAddressSchema>;
