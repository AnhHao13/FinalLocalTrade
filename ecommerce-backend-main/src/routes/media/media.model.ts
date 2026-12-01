import { MediaStatus, MediaType } from 'src/shared/foundation';
import { z } from 'zod';

export const MediaSchema = z.object({
  id: z.number(),
  url: z.string().max(2000),
  key: z.string().max(1000),
  type: z.enum([MediaType.IMAGE, MediaType.VIDEO]),
  status: z.enum([
    MediaStatus.PENDING,
    MediaStatus.UPLOADED,
    MediaStatus.FAILED,
  ]),

  // File metadata
  filename: z.string().max(500),
  mimeType: z.string().max(100),
  size: z.number().int().nonnegative(),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  duration: z.number().nonnegative().nullable(),
  blurhash: z.string().max(200).nullable(),

  // Categorization
  folder: z.string().max(100),
  isPublic: z.boolean(),

  // Ownership
  createdById: z.number(),

  deletedAt: z.coerce.date().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type MediaModelType = z.infer<typeof MediaSchema>;

/** Schema for public responses (omit internal fields) */
export const MediaResponseSchema = MediaSchema.omit({
  deletedAt: true,
});

export type MediaResponseType = z.infer<typeof MediaResponseSchema>;

export const CreateMediaPayloadSchema = z.object({
  url: z.string().max(2000),
  key: z.string().max(1000),
  type: z.enum([MediaType.IMAGE, MediaType.VIDEO]),
  status: z.enum([
    MediaStatus.PENDING,
    MediaStatus.UPLOADED,
    MediaStatus.FAILED,
  ]),
  filename: z.string().max(500),
  mimeType: z.string().max(100),
  size: z.number().int().nonnegative(),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
  duration: z.number().nonnegative().nullable().optional(),
  blurhash: z.string().max(200).nullable().optional(),
  folder: z.string().max(100),
  isPublic: z.boolean(),
});

export type CreateMediaPayloadType = z.infer<typeof CreateMediaPayloadSchema>;

export const UpdateMediaPayloadSchema = z.object({
  url: z.string().max(2000).optional(),
  status: z
    .enum([MediaStatus.PENDING, MediaStatus.UPLOADED, MediaStatus.FAILED])
    .optional(),
  size: z.number().int().nonnegative().optional(),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
  duration: z.number().nonnegative().nullable().optional(),
  blurhash: z.string().max(200).nullable().optional(),
});

export type UpdateMediaPayloadType = z.infer<typeof UpdateMediaPayloadSchema>;
