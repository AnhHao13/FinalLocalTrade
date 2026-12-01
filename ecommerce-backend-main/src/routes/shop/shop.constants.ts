import { HttpStatus } from '@nestjs/common';

import { ErrorMetadata } from 'src/shared/foundation';

export const SHOP_SUCCESS = {
  REGISTER_SUCCESS: 'Shop.RegisterSuccess',
  UPDATE_SUCCESS: 'Shop.UpdateSuccess',
  GET_SUCCESS: 'Shop.GetSuccess',
} as const;

export type ShopSuccessKey = keyof typeof SHOP_SUCCESS;

export const SHOP_ERROR_REGISTRY = {
  SHOP_NOT_FOUND: {
    errorCode: 'SHOP_NOT_FOUND',
    messageKey: 'Shop.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Shop not found.',
  },
  SHOP_ALREADY_EXISTS: {
    errorCode: 'SHOP_ALREADY_EXISTS',
    messageKey: 'Shop.AlreadyExists',
    status: HttpStatus.CONFLICT,
    description: 'This user already has a registered shop.',
  },
  SHOP_GHN_CREATION_FAILED: {
    errorCode: 'SHOP_GHN_CREATION_FAILED',
    messageKey: 'Shop.GhnCreationFailed',
    status: HttpStatus.BAD_GATEWAY,
    description: 'Failed to create shop on GHN.',
  },
  SHOP_NOT_SELLER: {
    errorCode: 'SHOP_NOT_SELLER',
    messageKey: 'Shop.NotSeller',
    status: HttpStatus.FORBIDDEN,
    description: 'Only seller accounts can manage shops.',
  },
  SHOP_INACTIVE: {
    errorCode: 'SHOP_INACTIVE',
    messageKey: 'Shop.Inactive',
    status: HttpStatus.FORBIDDEN,
    description: 'This shop is currently inactive.',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type ShopErrorKey = keyof typeof SHOP_ERROR_REGISTRY;
