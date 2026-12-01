import { createZodDto } from 'nestjs-zod';
import z from 'zod';

export const PlaceDetailParamsSchema = z
  .object({
    placeId: z.string().min(1).max(200),
  })
  .strict();

export type PlaceDetailParamsType = z.infer<typeof PlaceDetailParamsSchema>;

export class PlaceDetailParamsDto extends createZodDto(
  PlaceDetailParamsSchema,
) {}

export const GetDistrictsParamsSchema = z
  .object({
    provinceId: z.coerce.number().int().positive(),
  })
  .strict();

export type GetDistrictsParamsType = z.infer<typeof GetDistrictsParamsSchema>;

export class GetDistrictsParamsDto extends createZodDto(
  GetDistrictsParamsSchema,
) {}

export const GetWardsParamsSchema = z
  .object({
    districtId: z.coerce.number().int().positive(),
  })
  .strict();

export type GetWardsParamsType = z.infer<typeof GetWardsParamsSchema>;

export class GetWardsParamsDto extends createZodDto(GetWardsParamsSchema) {}
