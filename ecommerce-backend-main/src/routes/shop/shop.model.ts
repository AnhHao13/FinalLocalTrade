import { z } from 'zod';

/**
 * Shop model schema — represents the DB shape.
 * Uses z.coerce.date() for Date fields to handle both Date objects and ISO strings.
 */
export const ShopSchema = z.object({
  id: z.number(),
  userId: z.number(),
  name: z.string().max(500),
  phoneNumber: z.string(),
  email: z.string().nullable(),
  provinceId: z.number(),
  provinceName: z.string(),
  districtId: z.number(),
  districtName: z.string(),
  wardCode: z.string(),
  wardName: z.string(),
  detail: z.string(),
  ghnShopId: z.number().nullable(),
  isActive: z.boolean(),
  deletedAt: z.coerce.date().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type ShopType = z.infer<typeof ShopSchema>;
