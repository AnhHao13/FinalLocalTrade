import { Injectable } from '@nestjs/common';
import OpenAI from 'openai';
import { zodTextFormat } from 'openai/helpers/zod';
import z from 'zod';

import { envConfig } from 'src/shared/platform';

import {
  ExtractVariantsFromImagesRequestType,
  GenerateContentRequestType,
  RecommendProductsRequestType,
  TranslateContentRequestType,
} from './dto';
import {
  AI_DEFAULTS,
  AI_PROMPTS,
  AI_RECOMMENDATION_SCORES,
  AI_RESPONSE_FORMATS,
} from './ai.constant';
import { AIErrors } from './ai.exception';
import {
  GeneratedContentSchema,
  RecommendationSchema,
  TranslatedContentSchema,
  VariantExtractionSchema,
} from './ai.schema';
import type {
  RankedCandidate,
  RecentOrder,
  RecommendationCandidate,
  RecommendationSeedProduct,
} from './ai.model';
import { AiRepository } from './ai.repo';

@Injectable()
export class AiService {
  private readonly client: OpenAI | null = envConfig.OPENAI_API_KEY
    ? new OpenAI({ apiKey: envConfig.OPENAI_API_KEY })
    : null;

  constructor(private readonly aiRepository: AiRepository) {}

  async recommendProducts(
    activeUserId: number | undefined,
    data: RecommendProductsRequestType,
  ) {
    const limit = data.limit ?? AI_DEFAULTS.RECOMMENDATION_LIMIT;
    const userId = this.resolveRecommendationUserId(activeUserId, data.userId);

    const recentOrders = await this.findRecentOrders(userId);
    const seedProduct = await this.findSeedProduct(data.productId);
    const recommendationContext = this.buildRecommendationContext(
      recentOrders,
      seedProduct,
    );
    const candidates = await this.findRecommendationCandidates(
      recommendationContext.seenProductIds,
    );
    const heuristicRanked = this.rankCandidates(
      candidates,
      recommendationContext.preferredBrandIds,
      recommendationContext.preferredCategoryIds,
      limit,
    );
    const fallbackProducts = heuristicRanked
      .slice(0, limit)
      .map(({ product }) => product);

    if (!this.client || fallbackProducts.length === 0) {
      return fallbackProducts;
    }

    return this.rerankCandidates(
      heuristicRanked,
      seedProduct,
      limit,
      fallbackProducts,
    );
  }

  async generateContent(data: GenerateContentRequestType) {
    return this.parseStructuredJsonResponse(
      AI_PROMPTS.CONTENT_GENERATION_SYSTEM,
      data,
      GeneratedContentSchema,
      AI_RESPONSE_FORMATS.GENERATED_CONTENT,
    );
  }

  async translateContent(data: TranslateContentRequestType) {
    return this.parseStructuredJsonResponse(
      AI_PROMPTS.CONTENT_TRANSLATION_SYSTEM,
      data,
      TranslatedContentSchema,
      AI_RESPONSE_FORMATS.TRANSLATED_CONTENT,
    );
  }

  async extractVariantsFromImages(data: ExtractVariantsFromImagesRequestType) {
    const response = await this.ensureClient().responses.parse({
      model: envConfig.OPENAI_MODEL,
      input: [
        {
          role: 'user',
          content: [
            {
              type: 'input_text',
              text: this.buildVariantExtractionPrompt(data.hint),
            },
            ...data.imageUrls.map((imageUrl) => ({
              type: 'input_image' as const,
              image_url: imageUrl,
              detail: 'auto' as const,
            })),
          ],
        },
      ],
      text: {
        format: zodTextFormat(
          VariantExtractionSchema,
          AI_RESPONSE_FORMATS.VARIANT_EXTRACTION,
        ),
      },
    });

    return response.output_parsed;
  }

  private resolveRecommendationUserId(
    activeUserId: number | undefined,
    requestedUserId: number | undefined,
  ) {
    return activeUserId ?? requestedUserId;
  }

  private async findRecentOrders(
    userId: number | undefined,
  ): Promise<RecentOrder[]> {
    if (!userId) {
      return [];
    }

    return this.aiRepository.findRecentOrders(
      userId,
      AI_DEFAULTS.RECENT_ORDER_LOOKBACK,
    );
  }

  private async findSeedProduct(
    productId: number | undefined,
  ): Promise<RecommendationSeedProduct> {
    if (!productId) {
      return null;
    }

    return this.aiRepository.findSeedProduct(productId);
  }

  private buildRecommendationContext(
    recentOrders: RecentOrder[],
    seedProduct: RecommendationSeedProduct,
  ) {
    const seenProductIds = new Set<number>();
    const preferredBrandIds = new Set<number>();
    const preferredCategoryIds = new Set<number>();

    recentOrders.forEach((order) => {
      order.products.forEach((product) => {
        seenProductIds.add(product.id);
        preferredBrandIds.add(product.brandId);
        product.categories.forEach((category) =>
          preferredCategoryIds.add(category.id),
        );
      });
    });

    if (seedProduct) {
      seenProductIds.add(seedProduct.id);
      preferredBrandIds.add(seedProduct.brandId);
      seedProduct.categories.forEach((category) =>
        preferredCategoryIds.add(category.id),
      );
    }

    return {
      seenProductIds,
      preferredBrandIds,
      preferredCategoryIds,
    };
  }

  private async findRecommendationCandidates(
    seenProductIds: Set<number>,
  ): Promise<RecommendationCandidate[]> {
    return this.aiRepository.findRecommendationCandidates(
      Array.from(seenProductIds),
      AI_DEFAULTS.RECOMMENDATION_CANDIDATE_LIMIT,
    );
  }

  private rankCandidates(
    candidates: RecommendationCandidate[],
    preferredBrandIds: Set<number>,
    preferredCategoryIds: Set<number>,
    limit: number,
  ): RankedCandidate[] {
    return candidates
      .map((product) => ({
        product,
        score: this.calculateRecommendationScore(
          product,
          preferredBrandIds,
          preferredCategoryIds,
        ),
      }))
      .sort((left, right) => right.score - left.score)
      .slice(0, Math.max(limit, AI_DEFAULTS.MIN_RECOMMENDATION_POOL));
  }

  private calculateRecommendationScore(
    product: RecommendationCandidate,
    preferredBrandIds: Set<number>,
    preferredCategoryIds: Set<number>,
  ) {
    const brandScore = preferredBrandIds.has(product.brandId)
      ? AI_RECOMMENDATION_SCORES.PREFERRED_BRAND
      : 0;
    const categoryScore =
      product.categories.filter((category) =>
        preferredCategoryIds.has(category.id),
      ).length * AI_RECOMMENDATION_SCORES.MATCHING_CATEGORY;

    return brandScore + categoryScore;
  }

  private async rerankCandidates(
    heuristicRanked: RankedCandidate[],
    seedProduct: RecommendationSeedProduct,
    limit: number,
    fallbackProducts: RecommendationCandidate[],
  ) {
    const reranked = await this.client!.responses.parse({
      model: envConfig.OPENAI_MODEL,
      input: [
        {
          role: 'system',
          content: AI_PROMPTS.RECOMMENDATION_SYSTEM,
        },
        {
          role: 'user',
          content: JSON.stringify({
            seedProduct: seedProduct
              ? {
                  name: seedProduct.name,
                  brand: seedProduct.brand.name,
                  categories: seedProduct.categories.map(
                    (category) => category.name,
                  ),
                  basePrice: seedProduct.basePrice,
                }
              : null,
            candidates: heuristicRanked.map(({ product }) => ({
              id: product.id,
              name: product.name,
              brand: product.brand.name,
              categories: product.categories.map((category) => category.name),
              basePrice: product.basePrice,
            })),
          }),
        },
      ],
      text: {
        format: zodTextFormat(
          RecommendationSchema,
          AI_RESPONSE_FORMATS.PRODUCT_RECOMMENDATIONS,
        ),
      },
    });

    const productsById = new Map(
      heuristicRanked.map(({ product }) => [product.id, product]),
    );
    const rerankedProducts = (reranked.output_parsed?.productIds ?? [])
      .map((id) => productsById.get(id))
      .filter((product): product is RecommendationCandidate => Boolean(product))
      .slice(0, limit);

    return rerankedProducts.length > 0 ? rerankedProducts : fallbackProducts;
  }

  private async parseStructuredJsonResponse<TSchema extends z.ZodTypeAny>(
    systemPrompt: string,
    payload: unknown,
    schema: TSchema,
    formatName: string,
  ) {
    const response = await this.ensureClient().responses.parse({
      model: envConfig.OPENAI_MODEL,
      input: [
        {
          role: 'system',
          content: systemPrompt,
        },
        {
          role: 'user',
          content: JSON.stringify(payload),
        },
      ],
      text: {
        format: zodTextFormat(schema, formatName),
      },
    });

    return response.output_parsed;
  }

  private buildVariantExtractionPrompt(hint: string | undefined) {
    return [...AI_PROMPTS.VARIANT_EXTRACTION_LINES, hint ? `Hint: ${hint}` : '']
      .filter(Boolean)
      .join('\n');
  }

  private ensureClient() {
    if (!this.client) {
      throw AIErrors.ProviderNotConfigured();
    }

    return this.client;
  }
}
