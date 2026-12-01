import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { VALID_FOLDERS, ALL_MEDIA_MIME_TYPES } from 'src/shared/foundation';

/**
 * Request body to generate a presigned upload URL.
 * Client calls this FIRST, then uploads directly to S3.
 */
export const PresignUploadRequestSchema = z
  .object({
    filename: z
      .string()
      .min(1)
      .max(500)
      .describe('Original filename (with extension)'),
    folder: z
      .enum(VALID_FOLDERS as [string, ...string[]])
      .describe('Target folder — determines allowed types and size limits'),
    contentType: z
      .enum(ALL_MEDIA_MIME_TYPES as unknown as [string, ...string[]])
      .describe('MIME type of the file to upload'),
    size: z.number().int().positive().describe('File size in bytes'),
  })
  .strict();

export type PresignUploadRequestType = z.infer<
  typeof PresignUploadRequestSchema
>;

export class PresignUploadRequestDto extends createZodDto(
  PresignUploadRequestSchema,
) {}

/**
 * Response returned after generating a presigned URL.
 */
export const PresignUploadResponseSchema = z.object({
  presignedUrl: z.string().url(),
  key: z.string(),
  expiresAt: z.coerce.date(),
});

export type PresignUploadResponseType = z.infer<
  typeof PresignUploadResponseSchema
>;

export class PresignUploadResponseDto extends createZodDto(
  PresignUploadResponseSchema,
) {}

/**
 * Request to confirm an upload after the client pushed to S3.
 */
export const ConfirmUploadRequestSchema = z
  .object({
    key: z
      .string()
      .min(1)
      .max(1000)
      .describe('S3 object key returned from presign'),
  })
  .strict();

export type ConfirmUploadRequestType = z.infer<
  typeof ConfirmUploadRequestSchema
>;

export class ConfirmUploadRequestDto extends createZodDto(
  ConfirmUploadRequestSchema,
) {}

/**
 * Batch presigned URL request (multiple files at once).
 */
export const BatchPresignUploadRequestSchema = z
  .object({
    files: z
      .array(PresignUploadRequestSchema)
      .min(1)
      .max(10)
      .describe('Array of files to generate presigned URLs for'),
  })
  .strict();

export type BatchPresignUploadRequestType = z.infer<
  typeof BatchPresignUploadRequestSchema
>;

export class BatchPresignUploadRequestDto extends createZodDto(
  BatchPresignUploadRequestSchema,
) {}

/**
 * Batch presigned URL response.
 */
export const BatchPresignUploadResponseSchema = z.object({
  results: z.array(
    z.object({
      presignedUrl: z.string().url(),
      key: z.string(),
      filename: z.string(),
      expiresAt: z.coerce.date(),
    }),
  ),
});

export type BatchPresignUploadResponseType = z.infer<
  typeof BatchPresignUploadResponseSchema
>;

export class BatchPresignUploadResponseDto extends createZodDto(
  BatchPresignUploadResponseSchema,
) {}
