import z from 'zod';

export const GhnProvinceSchema = z.object({
  ProvinceID: z.number(),
  ProvinceName: z.string(),
  NameExtension: z.array(z.string()).optional(),
  Code: z.string().optional(),
});

export const GhnDistrictSchema = z.object({
  DistrictID: z.number(),
  ProvinceID: z.number(),
  DistrictName: z.string(),
  Code: z.string().optional(),
  Type: z.number().optional(),
  SupportType: z.number().optional(),
  NameExtension: z.array(z.string()).optional(),
});

export const GhnWardSchema = z.object({
  WardCode: z.string(),
  DistrictID: z.number(),
  WardName: z.string(),
  NameExtension: z.array(z.string()).optional(),
  SupportType: z.number().optional(),
});

export const GoongPredictionSchema = z.object({
  description: z.string(),
  place_id: z.string(),
  structured_formatting: z.object({
    main_text: z.string(),
    secondary_text: z.string(),
  }),
  compound: z.object({
    district: z.string(),
    commune: z.string(),
    province: z.string(),
  }),
});

export const GoongPlaceDetailResultSchema = z.object({
  place_id: z.string(),
  formatted_address: z.string(),
  geometry: z.object({
    location: z.object({
      lat: z.number(),
      lng: z.number(),
    }),
  }),
  compound: z.object({
    district: z.string(),
    commune: z.string(),
    province: z.string(),
  }),
  name: z.string(),
});
