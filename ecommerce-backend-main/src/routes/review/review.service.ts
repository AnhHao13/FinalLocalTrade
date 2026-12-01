import { Injectable } from '@nestjs/common';

import { Filter, PaginationWithSortType } from 'src/shared/http';

import {
  CreateReviewRequestType,
  UpdateReviewRequestType,
} from './dto';
import { ReviewErrors } from './review.exception';
import { ReviewRepository } from './review.repo';

@Injectable()
export class ReviewService {
  constructor(private readonly reviewRepository: ReviewRepository) {}

  // ─── Queries ───────────────────────────────────────────────────────

  /** Paginated list of reviews for a specific product */
  async getProductReviews({
    productId,
    query,
    filters = [],
  }: {
    productId: number;
    query: PaginationWithSortType;
    filters?: Filter[];
  }) {
    return this.reviewRepository.listProductReviews(productId, query, filters);
  }

  // ─── Commands ──────────────────────────────────────────────────────

  /**
   * Create a review for a product in a delivered order.
   * Guards: order must be delivered and contain the product; no duplicate reviews.
   */
  async createReview(userId: number, data: CreateReviewRequestType) {
    const order = await this.reviewRepository.findEligibleOrder(
      data.orderId,
      userId,
      data.productId,
    );
    if (!order) {
      throw ReviewErrors.OrderNotEligible();
    }

    const existing = await this.reviewRepository.findExistingReview(
      data.orderId,
      data.productId,
    );
    if (existing) {
      throw ReviewErrors.AlreadyExists();
    }

    return this.reviewRepository.createReview(userId, data);
  }

  /**
   * Update an existing review.
   * Guards: review must exist and belong to the user.
   */
  async updateReview(
    userId: number,
    reviewId: number,
    data: UpdateReviewRequestType,
  ) {
    const review = await this.reviewRepository.findReviewById(reviewId);
    if (!review || review.userId !== userId) {
      throw ReviewErrors.NotFound();
    }

    return this.reviewRepository.updateReviewWithMedias(reviewId, data);
  }
}

