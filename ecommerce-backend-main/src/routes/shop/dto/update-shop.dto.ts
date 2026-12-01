import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { phoneSchema } from 'src/shared/foundation';

/**
 * Update shop — all fields optional.
 * If address fields change, a new GHN shop will be created.
 */
export const UpdateShopRequestSchema = z
  .object({
    name: z.string().min(1).max(200).trim().optional(),
    phoneNumber: phoneSchema.optional(),
    email: z.string().email().nullable().optional(),
    provinceId: z.number().int().positive().optional(),
    provinceName: z.string().min(1).max(200).optional(),
    districtId: z.number().int().positive().optional(),
    districtName: z.string().min(1).max(200).optional(),
    wardCode: z.string().min(1).max(20).optional(),
    wardName: z.string().min(1).max(200).optional(),
    detail: z.string().min(1).max(500).trim().optional(),
  })
  .strict();

export type UpdateShopRequestType = z.infer<typeof UpdateShopRequestSchema>;

export class UpdateShopRequestDto extends createZodDto(
  UpdateShopRequestSchema,
) {}
