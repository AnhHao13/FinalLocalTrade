import { HttpStatus } from '@nestjs/common';

import { ErrorMetadata } from 'src/shared/foundation';

export const REVIEW_SUCCESS = {
  CREATED: 'Review.Created',
  UPDATED: 'Review.Updated',
} as const;

export type ReviewSuccessKey = keyof typeof REVIEW_SUCCESS;

export const REVIEW_ERROR_REGISTRY = {
  ORDER_NOT_ELIGIBLE: {
    errorCode: 'REVIEW_ORDER_NOT_ELIGIBLE',
    messageKey: 'Review.OrderNotEligible',
    status: HttpStatus.CONFLICT,
    description: 'You can only review products from delivered orders.',
  },
  REVIEW_ALREADY_EXISTS: {
    errorCode: 'REVIEW_ALREADY_EXISTS',
    messageKey: 'Review.AlreadyExists',
    status: HttpStatus.CONFLICT,
    description: 'Review already exists for this order item.',
  },
  REVIEW_NOT_FOUND: {
    errorCode: 'REVIEW_NOT_FOUND',
    messageKey: 'Review.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Review not found.',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type ReviewErrorKey = keyof typeof REVIEW_ERROR_REGISTRY;
