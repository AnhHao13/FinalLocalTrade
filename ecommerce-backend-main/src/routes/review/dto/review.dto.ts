import { createZodDto } from 'nestjs-zod';
import z from 'zod';

import { MediaType } from 'src/shared/foundation';

export const ReviewMediaInputSchema = z
  .object({
    url: z.string().url(),
    type: z.enum([MediaType.IMAGE, MediaType.VIDEO]).optional().default(MediaType.IMAGE),
  })
  .strict();

export const CreateReviewRequestSchema = z
  .object({
    orderId: z.coerce.number().int().positive(),
    productId: z.coerce.number().int().positive(),
    rating: z.coerce.number().int().min(1).max(5),
    content: z.string().min(1).max(5000),
    medias: z.array(ReviewMediaInputSchema).optional().default([]),
  })
  .strict();

export const UpdateReviewRequestSchema = z
  .object({
    rating: z.coerce.number().int().min(1).max(5).optional(),
    content: z.string().min(1).max(5000).optional(),
    medias: z.array(ReviewMediaInputSchema).optional(),
  })
  .strict();

export const ReviewParamsSchema = z
  .object({
    reviewId: z.coerce.number().int().positive(),
  })
  .strict();

export const ProductReviewParamsSchema = z
  .object({
    productId: z.coerce.number().int().positive(),
  })
  .strict();

export class CreateReviewRequestDto extends createZodDto(
  CreateReviewRequestSchema,
) {}
export class UpdateReviewRequestDto extends createZodDto(
  UpdateReviewRequestSchema,
) {}
export class ReviewParamsDto extends createZodDto(ReviewParamsSchema) {}
export class ProductReviewParamsDto extends createZodDto(
  ProductReviewParamsSchema,
) {}

export type CreateReviewRequestType = z.infer<typeof CreateReviewRequestSchema>;
export type UpdateReviewRequestType = z.infer<typeof UpdateReviewRequestSchema>;
