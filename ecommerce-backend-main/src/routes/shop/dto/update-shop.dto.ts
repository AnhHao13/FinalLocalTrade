import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { phoneSchema } from 'src/shared/foundation';

export const UpdateShopRequestSchema = z
  .object({
    name: z.string().min(1).max(200).trim().optional(),
    phoneNumber: phoneSchema.optional(),
    email: z.string().email().nullable().optional(),
    provinceId: z.number().int().nonnegative().optional(),
    provinceName: z.string().min(1).max(200).optional(),
    districtId: z.number().int().nonnegative().optional(),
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
