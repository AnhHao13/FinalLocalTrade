import { createErrorFactory } from 'src/shared/foundation';

import { REVIEW_ERROR_REGISTRY } from './review.constants';

const create = createErrorFactory(REVIEW_ERROR_REGISTRY);

export const ReviewErrors = {
  OrderNotEligible: () => create('ORDER_NOT_ELIGIBLE', { field: 'orderId' }),
  AlreadyExists: () => create('REVIEW_ALREADY_EXISTS'),
  NotFound: () => create('REVIEW_NOT_FOUND', { field: 'reviewId' }),
} as const;
