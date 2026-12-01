import { HttpStatus } from '@nestjs/common';

import { ErrorMetadata } from 'src/shared/foundation';

export const AI_DEFAULTS = {
  RECOMMENDATION_LIMIT: 6,
  MAX_RECOMMENDATION_LIMIT: 20,
  RECOMMENDATION_CANDIDATE_LIMIT: 24,
  MIN_RECOMMENDATION_POOL: 8,
  RECENT_ORDER_LOOKBACK: 10,
  MAX_TITLE_LENGTH: 500,
  MAX_LANGUAGE_LENGTH: 10,
  MAX_KEYWORD_LENGTH: 100,
  MAX_CONTEXT_LENGTH: 10_000,
  MAX_CONTENT_LENGTH: 20_000,
  MAX_TARGET_LANGUAGES: 10,
  MAX_IMAGE_URLS: 6,
  MAX_HINT_LENGTH: 1_000,
} as const;

export const AI_RECOMMENDATION_SCORES = {
  PREFERRED_BRAND: 4,
  MATCHING_CATEGORY: 2,
} as const;

export const AI_RESPONSE_FORMATS = {
  GENERATED_CONTENT: 'generated_content',
  TRANSLATED_CONTENT: 'translated_content',
  VARIANT_EXTRACTION: 'variant_extraction',
  PRODUCT_RECOMMENDATIONS: 'product_recommendations',
} as const;

export const AI_PROMPTS = {
  RECOMMENDATION_SYSTEM:
    'You are a recommendation engine for a Vietnamese ecommerce store. Return only product IDs that best match the provided shopping context.',
  CONTENT_GENERATION_SYSTEM:
    'You generate high-converting ecommerce content in Vietnamese or the requested language. Keep it factual, concise, and suitable for a student ecommerce project.',
  CONTENT_TRANSLATION_SYSTEM:
    'Translate the provided content accurately. Preserve ecommerce terminology and formatting. Output only the requested languages.',
  VARIANT_EXTRACTION_LINES: [
    'Analyze the product images and infer a product setup suitable for an ecommerce catalog.',
    'Return a suggested product name, brand if visible, short summary, categories, variant axes, and SKU suggestions.',
  ],
} as const;

export const AI_SUCCESS = {
  RECOMMENDATIONS_READY: 'AI.RecommendationsReady',
  CONTENT_GENERATED: 'AI.ContentGenerated',
  CONTENT_TRANSLATED: 'AI.ContentTranslated',
  VARIANTS_EXTRACTED: 'AI.VariantsExtracted',
} as const;

export type AiSuccessKey = keyof typeof AI_SUCCESS;

export const AI_ERROR_REGISTRY = {
  PROVIDER_NOT_CONFIGURED: {
    errorCode: 'AI_PROVIDER_NOT_CONFIGURED',
    messageKey: 'AI.ProviderNotConfigured',
    status: HttpStatus.SERVICE_UNAVAILABLE,
    description:
      'The AI provider is not configured for the current environment.',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type AiErrorKey = keyof typeof AI_ERROR_REGISTRY;
