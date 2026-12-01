import { createErrorFactory } from 'src/shared/foundation';

import { SHOP_ERROR_REGISTRY } from './shop.constants';

const create = createErrorFactory(SHOP_ERROR_REGISTRY);

export const ShopErrors = {
  NotFound: () => create('SHOP_NOT_FOUND'),
  AlreadyExists: () => create('SHOP_ALREADY_EXISTS'),
  GhnCreationFailed: () => create('SHOP_GHN_CREATION_FAILED'),
  NotSeller: () => create('SHOP_NOT_SELLER'),
  Inactive: () => create('SHOP_INACTIVE'),
} as const;
