import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { phoneSchema } from 'src/shared/foundation';

/**
 * Register shop (seller registration) — creates shop + GHN shop.
 * User must already have Seller role or will be upgraded.
 */
export const RegisterShopRequestSchema = z
  .object({
    name: z.string().min(1).max(200).trim(),
    phoneNumber: phoneSchema,
    email: z.string().email().optional(),
    provinceId: z.number().int().nonnegative(),
    provinceName: z.string().min(1).max(200),
    districtId: z.number().int().nonnegative(),
    districtName: z.string().min(1).max(200),
    wardCode: z.string().min(1).max(20),
    wardName: z.string().min(1).max(200),
    detail: z.string().min(1).max(500).trim(),
  })
  .strict();

export type RegisterShopRequestType = z.infer<typeof RegisterShopRequestSchema>;

export class RegisterShopRequestDto extends createZodDto(
  RegisterShopRequestSchema,
) {}
