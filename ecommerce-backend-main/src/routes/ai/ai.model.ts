/**
 * AI recommendation domain types.
 *
 * Extracted from AiService to follow the auth module pattern:
 * domain-level types live in `*.model.ts`, keeping services focused on logic.
 */
import { z } from 'zod';

export const RecommendationCategorySchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
});
export type RecommendationCategory = z.infer<
  typeof RecommendationCategorySchema
>;

export const RecommendationBrandSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
});
export type RecommendationBrand = z.infer<typeof RecommendationBrandSchema>;

export const RecommendationCandidateSchema = z.object({
  id: z.number().int().positive(),
  name: z.string(),
  brandId: z.number().int().positive(),
  basePrice: z.number().nonnegative(),
  brand: RecommendationBrandSchema,
  categories: z.array(RecommendationCategorySchema),
});
export type RecommendationCandidate = z.infer<
  typeof RecommendationCandidateSchema
>;

export type RecommendationSeedProduct = RecommendationCandidate | null;

export const RecentOrderSchema = z.object({
  products: z.array(
    z.object({
      id: z.number().int().positive(),
      brandId: z.number().int().positive(),
      categories: z.array(RecommendationCategorySchema),
    }),
  ),
});
export type RecentOrder = z.infer<typeof RecentOrderSchema>;

export const RankedCandidateSchema = z.object({
  product: RecommendationCandidateSchema,
  score: z.number(),
});
export type RankedCandidate = z.infer<typeof RankedCandidateSchema>;
