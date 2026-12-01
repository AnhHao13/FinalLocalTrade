import { HttpStatus } from '@nestjs/common';

import { ErrorMetadata } from 'src/shared/foundation';

export const COUPON_SUCCESS = {
  VALID: 'Coupon.Valid',
  CREATED: 'Coupon.Created',
  UPDATED: 'Coupon.Updated',
  DELETED: 'Coupon.Deleted',
} as const;

export type CouponSuccessKey = keyof typeof COUPON_SUCCESS;

export const COUPON_ERROR_REGISTRY = {
  NOT_FOUND: {
    errorCode: 'COUPON_NOT_FOUND',
    messageKey: 'Coupon.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Coupon not found',
  },
  INVALID: {
    errorCode: 'COUPON_INVALID',
    messageKey: 'Coupon.Invalid',
    status: HttpStatus.BAD_REQUEST,
    description: 'Coupon is not active or expired',
  },
  MIN_ORDER_NOT_MET: {
    errorCode: 'COUPON_MIN_ORDER',
    messageKey: 'Coupon.MinOrderNotMet',
    status: HttpStatus.BAD_REQUEST,
    description: 'Minimum order amount for this coupon is not met',
  },
  NOT_STARTED: {
    errorCode: 'COUPON_NOT_STARTED',
    messageKey: 'Coupon.NotStarted',
    status: HttpStatus.BAD_REQUEST,
    description: 'Coupon is not yet active',
  },
  EXPIRED: {
    errorCode: 'COUPON_EXPIRED',
    messageKey: 'Coupon.Expired',
    status: HttpStatus.BAD_REQUEST,
    description: 'Coupon is expired',
  },
  LIMIT_REACHED: {
    errorCode: 'COUPON_LIMIT_REACHED',
    messageKey: 'Coupon.LimitReached',
    status: HttpStatus.BAD_REQUEST,
    description: 'Global usage limit reached',
  },
  USER_LIMIT_REACHED: {
    errorCode: 'COUPON_USER_LIMIT',
    messageKey: 'Coupon.UserLimitReached',
    status: HttpStatus.BAD_REQUEST,
    description: 'Per user usage limit reached',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type CouponErrorKey = keyof typeof COUPON_ERROR_REGISTRY;
