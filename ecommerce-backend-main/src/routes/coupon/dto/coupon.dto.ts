import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

const CouponTypeEnum = z.enum(['PERCENTAGE', 'FIXED_AMOUNT', 'FREE_SHIPPING']);

const CreateCouponSchema = z.object({
  code: z.string().min(3).max(50).toUpperCase(),
  type: CouponTypeEnum,
  value: z.number().positive(),
  minOrderAmount: z.number().min(0).optional(),
  maxDiscount: z.number().positive().optional(),
  usageLimit: z.number().int().positive().optional(),
  perUserLimit: z.number().int().min(1).default(1),
  description: z.string().max(500).optional(),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().optional(),
});

const UpdateCouponSchema = CreateCouponSchema.partial();

const ValidateCouponSchema = z.object({
  code: z.string().min(1),
  orderAmount: z.number().positive(),
});

const CouponIdParamSchema = z.object({
  couponId: z.coerce.number().int().positive(),
});

export class CreateCouponDto extends createZodDto(CreateCouponSchema) {}
export class UpdateCouponDto extends createZodDto(UpdateCouponSchema) {}
export class ValidateCouponDto extends createZodDto(ValidateCouponSchema) {}
export class CouponIdParamDto extends createZodDto(CouponIdParamSchema) {}
