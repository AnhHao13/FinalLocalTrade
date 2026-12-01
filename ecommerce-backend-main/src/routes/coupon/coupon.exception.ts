import { createErrorFactory } from 'src/shared/foundation';

import { COUPON_ERROR_REGISTRY } from './coupon.constants';

const create = createErrorFactory(COUPON_ERROR_REGISTRY);

export const CouponErrors = {
  NotFound: () => create('NOT_FOUND'),
  NotStarted: () => create('NOT_STARTED'),
  Expired: () => create('EXPIRED'),
  Invalid: () => create('INVALID'),
  MinOrderNotMet: () => create('MIN_ORDER_NOT_MET'),
  LimitReached: () => create('LIMIT_REACHED'),
  UserLimitReached: () => create('USER_LIMIT_REACHED'),
} as const;
