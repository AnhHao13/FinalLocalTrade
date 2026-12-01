import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

const BannerPlacementEnum = z.enum([
  'HOME_HERO',
  'HOME_SECONDARY',
  'CATEGORY_TOP',
  'PRODUCT_SIDEBAR',
  'FLASH_SALE',
]);

const CreateBannerSchema = z.object({
  title: z.string().min(1).max(255),
  imageUrl: z.string().url(),
  linkUrl: z.string().url().optional(),
  placement: BannerPlacementEnum.default('HOME_HERO'),
  displayOrder: z.number().int().default(0),
  isActive: z.boolean().default(true),
  startAt: z.string().datetime().optional(),
  endAt: z.string().datetime().optional(),
});

const UpdateBannerSchema = CreateBannerSchema.partial();

const GetBannersQuerySchema = z.object({
  placement: BannerPlacementEnum.optional(),
});

const BannerIdParamSchema = z.object({
  bannerId: z.coerce.number().int().positive(),
});

export class CreateBannerDto extends createZodDto(CreateBannerSchema) {}
export class UpdateBannerDto extends createZodDto(UpdateBannerSchema) {}
export class GetBannersQueryDto extends createZodDto(GetBannersQuerySchema) {}
export class BannerIdParamDto extends createZodDto(BannerIdParamSchema) {}
