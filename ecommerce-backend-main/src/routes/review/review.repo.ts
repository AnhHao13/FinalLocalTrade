import { Injectable } from '@nestjs/common';
import { Prisma } from 'generated/prisma/client';

import { OrderStatus } from 'src/shared/foundation';
import { PrismaService } from 'src/shared/platform';
import {
  Filter,
  PaginatedResponse,
  PaginationQueryBuilder,
  PaginationWithSortType,
} from 'src/shared/http';

import { CreateReviewRequestType, UpdateReviewRequestType } from './dto';

/** Include media attachments in review results */
const REVIEW_INCLUDE = {
  medias: true,
} as const;

type ReviewWithMedias = Prisma.ReviewGetPayload<{
  include: typeof REVIEW_INCLUDE;
}>;

@Injectable()
export class ReviewRepository {
  constructor(private readonly prismaService: PrismaService) {}

  // ─── Queries ───────────────────────────────────────────────────────

  /** Paginated list of reviews for a given product */
  async listProductReviews(
    productId: number,
    query: PaginationWithSortType,
    filters: Filter[] = [],
  ): Promise<PaginatedResponse<ReviewWithMedias>> {
    const builder = new PaginationQueryBuilder({
      ...query,
      filters,
      allowedFilterFields: ['rating', 'createdAt'],
      allowedSortFields: ['createdAt', 'updatedAt', 'rating'],
      baseWhere: {
        productId,
      },
    });

    const [items, totalItems] = await Promise.all([
      this.prismaService.review.findMany({
        where: builder.where,
        orderBy: builder.orderBy,
        skip: builder.skip,
        take: builder.take,
        include: {
          ...REVIEW_INCLUDE,
          user: {
            select: { id: true, name: true, avatar: true },
          },
        },
      }),
      this.prismaService.review.count({ where: builder.where }),
    ]);

    return builder.createResponse(items, totalItems);
  }

  /** Find a single review by ID */
  async findReviewById(reviewId: number) {
    return this.prismaService.review.findUnique({
      where: { id: reviewId },
      include: REVIEW_INCLUDE,
    });
  }

  /**
   * Check if the user's order is eligible for review.
   * Must be a delivered order containing the specified product.
   */
  async findEligibleOrder(orderId: number, userId: number, productId: number) {
    return this.prismaService.order.findFirst({
      where: {
        id: orderId,
        userId,
        status: OrderStatus.DELIVERED,
        deletedAt: null,
        products: {
          some: { id: productId },
        },
      },
      select: { id: true },
    });
  }

  /** Check if a review already exists for a given order + product */
  async findExistingReview(orderId: number, productId: number) {
    return this.prismaService.review.findUnique({
      where: {
        orderId_productId: {
          orderId,
          productId,
        },
      },
    });
  }

  // ─── Commands ──────────────────────────────────────────────────────

  /** Create a review with media attachments */
  async createReview(userId: number, data: CreateReviewRequestType) {
    return this.prismaService.review.create({
      data: {
        orderId: data.orderId,
        productId: data.productId,
        userId,
        rating: data.rating,
        content: data.content,
        medias: {
          create: data.medias.map((media) => ({
            url: media.url,
            type: media.type,
          })),
        },
      },
      include: REVIEW_INCLUDE,
    });
  }

  /** Update a review and replace its media attachments in a transaction */
  async updateReviewWithMedias(
    reviewId: number,
    data: UpdateReviewRequestType,
  ) {
    return this.prismaService.$transaction(async (tx) => {
      await tx.review.update({
        where: { id: reviewId },
        data: {
          ...(data.rating !== undefined && { rating: data.rating }),
          ...(data.content !== undefined && { content: data.content }),
          updateCount: { increment: 1 },
        },
      });

      if (data.medias) {
        await tx.reviewMedia.deleteMany({
          where: { reviewId },
        });
        if (data.medias.length > 0) {
          await tx.reviewMedia.createMany({
            data: data.medias.map((media) => ({
              reviewId,
              url: media.url,
              type: media.type,
            })),
          });
        }
      }

      return tx.review.findUnique({
        where: { id: reviewId },
        include: REVIEW_INCLUDE,
      });
    });
  }
}
