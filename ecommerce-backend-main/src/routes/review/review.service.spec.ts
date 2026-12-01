/// <reference types="jest" />

import { ConflictException, NotFoundException } from '@nestjs/common';

import { ReviewService } from './review.service';

describe('ReviewService', () => {
  it('rejects review creation when order is not eligible', async () => {
    const reviewRepository = {
      findEligibleOrder: jest.fn().mockResolvedValue(null),
      findExistingReview: jest.fn(),
      createReview: jest.fn(),
    };

    const service = new ReviewService(reviewRepository as any);

    await expect(
      service.createReview(1, {
        orderId: 10,
        productId: 20,
        rating: 5,
        content: 'great',
        medias: [],
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects duplicate review creation', async () => {
    const reviewRepository = {
      findEligibleOrder: jest.fn().mockResolvedValue({ id: 10 }),
      findExistingReview: jest.fn().mockResolvedValue({ id: 99 }),
      createReview: jest.fn(),
    };

    const service = new ReviewService(reviewRepository as any);

    await expect(
      service.createReview(1, {
        orderId: 10,
        productId: 20,
        rating: 5,
        content: 'great',
        medias: [],
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('creates review when eligible and not duplicated', async () => {
    const created = { id: 5, rating: 5 };
    const reviewRepository = {
      findEligibleOrder: jest.fn().mockResolvedValue({ id: 10 }),
      findExistingReview: jest.fn().mockResolvedValue(null),
      createReview: jest.fn().mockResolvedValue(created),
    };

    const service = new ReviewService(reviewRepository as any);

    const result = await service.createReview(1, {
      orderId: 10,
      productId: 20,
      rating: 5,
      content: 'great',
      medias: [],
    });

    expect(reviewRepository.createReview).toHaveBeenCalled();
    expect(result).toEqual(created);
  });

  it('rejects update when review is missing', async () => {
    const reviewRepository = {
      findReviewById: jest.fn().mockResolvedValue(null),
      updateReviewWithMedias: jest.fn(),
    };

    const service = new ReviewService(reviewRepository as any);

    await expect(
      service.updateReview(1, 123, { rating: 4 }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects update when review owner mismatches', async () => {
    const reviewRepository = {
      findReviewById: jest.fn().mockResolvedValue({ id: 123, userId: 2 }),
      updateReviewWithMedias: jest.fn(),
    };

    const service = new ReviewService(reviewRepository as any);

    await expect(
      service.updateReview(1, 123, { rating: 4 }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('updates review when owner matches', async () => {
    const updated = { id: 123, rating: 4 };
    const reviewRepository = {
      findReviewById: jest.fn().mockResolvedValue({ id: 123, userId: 1 }),
      updateReviewWithMedias: jest.fn().mockResolvedValue(updated),
    };

    const service = new ReviewService(reviewRepository as any);

    const result = await service.updateReview(1, 123, { rating: 4 });

    expect(reviewRepository.updateReviewWithMedias).toHaveBeenCalledWith(123, {
      rating: 4,
    });
    expect(result).toEqual(updated);
  });
});
