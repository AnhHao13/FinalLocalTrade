import z from 'zod';

export const GeneratedContentSchema = z.object({
  title: z.string(),
  summary: z.string(),
  content: z.string(),
  seoTitle: z.string(),
  seoDescription: z.string(),
  tags: z.array(z.string()),
});

export const TranslatedContentSchema = z.object({
  translations: z.array(
    z.object({
      language: z.string(),
      title: z.string().optional(),
      content: z.string(),
    }),
  ),
});

export const VariantExtractionSchema = z.object({
  suggestedName: z.string(),
  brand: z.string().optional(),
  summary: z.string(),
  categories: z.array(z.string()),
  variants: z.array(
    z.object({
      name: z.string(),
      values: z.array(z.string()),
    }),
  ),
  skus: z.array(
    z.object({
      value: z.string(),
      priceHint: z.number().optional(),
      imageSourceIndex: z.number().int().nonnegative().optional(),
      barcode: z.string().optional(),
    }),
  ),
  confidence: z.number().min(0).max(1),
});

export const RecommendationSchema = z.object({
  productIds: z.array(z.number().int().positive()),
});
