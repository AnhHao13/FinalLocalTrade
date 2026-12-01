import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { MediaResponseSchema } from '../media.model';
import { createPaginatedResponseSchema } from 'src/shared/http';

/** Allowed filter fields for media list */
export const MEDIA_ALLOWED_FILTER_FIELDS = [
  'type',
  'status',
  'folder',
  'mimeType',
  'isPublic',
  'createdById',
];

/** Allowed sort fields for media list */
export const MEDIA_ALLOWED_SORT_FIELDS = [
  'id',
  'size',
  'createdAt',
  'updatedAt',
  'folder',
  'type',
];

export const GetMediasResponseSchema =
  createPaginatedResponseSchema(MediaResponseSchema);

export const GetMediaParamsSchema = z
  .object({
    mediaId: z.coerce.number(),
  })
  .strict();

export const GetMediaDetailResponseSchema = MediaResponseSchema;

export type GetMediasResponseType = z.infer<typeof GetMediasResponseSchema>;

export class GetMediasResponseDto extends createZodDto(
  GetMediasResponseSchema,
) {}

export type GetMediaParamsType = z.infer<typeof GetMediaParamsSchema>;

export class GetMediaParamsDto extends createZodDto(GetMediaParamsSchema) {}

export type GetMediaDetailResponseType = z.infer<
  typeof GetMediaDetailResponseSchema
>;

export class GetMediaDetailResponseDto extends createZodDto(
  GetMediaDetailResponseSchema,
) {}
