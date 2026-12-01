import { createZodDto } from 'nestjs-zod';
import z from 'zod';

import {
  GhnDistrictSchema,
  GhnProvinceSchema,
  GhnWardSchema,
  GoongPlaceDetailResultSchema,
  GoongPredictionSchema,
} from './shared.schema';

export const GetProvincesResponseSchema = z.object({
  data: z.array(GhnProvinceSchema),
});

export class GetProvincesResponseDto extends createZodDto(
  GetProvincesResponseSchema,
) {}

export const GetDistrictsResponseSchema = z.object({
  data: z.array(GhnDistrictSchema),
});

export class GetDistrictsResponseDto extends createZodDto(
  GetDistrictsResponseSchema,
) {}

export const GetWardsResponseSchema = z.object({
  data: z.array(GhnWardSchema),
});

export class GetWardsResponseDto extends createZodDto(GetWardsResponseSchema) {}

export const AutocompleteResponseSchema = z.object({
  data: z.array(GoongPredictionSchema),
});

export class AutocompleteResponseDto extends createZodDto(
  AutocompleteResponseSchema,
) {}

export const PlaceDetailResponseSchema = z.object({
  data: GoongPlaceDetailResultSchema.nullable(),
});

export class PlaceDetailResponseDto extends createZodDto(
  PlaceDetailResponseSchema,
) {}
