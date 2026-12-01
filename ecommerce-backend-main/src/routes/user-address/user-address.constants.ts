import { HttpStatus } from '@nestjs/common';

import { type ErrorMetadata } from 'src/shared/foundation';

export const USER_ADDRESS_SUCCESS = {
  CREATE_SUCCESS: 'UserAddress.CreateSuccess',
  UPDATE_SUCCESS: 'UserAddress.UpdateSuccess',
  DELETE_SUCCESS: 'UserAddress.DeleteSuccess',
  SET_DEFAULT_SUCCESS: 'UserAddress.SetDefaultSuccess',
} as const;

export type UserAddressSuccessKey = keyof typeof USER_ADDRESS_SUCCESS;

export const USER_ADDRESS_ERROR_REGISTRY = {
  ADDRESS_NOT_FOUND: {
    errorCode: 'ADDR_NOT_FOUND',
    messageKey: 'UserAddress.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'User address not found.',
  },
  ADDRESS_LIMIT_REACHED: {
    errorCode: 'ADDR_LIMIT_REACHED',
    messageKey: 'UserAddress.LimitReached',
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description: 'Maximum number of addresses reached.',
  },
  CANNOT_DELETE_DEFAULT: {
    errorCode: 'ADDR_CANNOT_DELETE_DEFAULT',
    messageKey: 'UserAddress.CannotDeleteDefault',
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description:
      'Cannot delete the default address. Set another address as default first.',
  },
  CANNOT_UNSET_DEFAULT: {
    errorCode: 'ADDR_CANNOT_UNSET_DEFAULT',
    messageKey: 'UserAddress.CannotUnsetDefault',
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description:
      'Cannot remove the default flag. Set another address as default instead.',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type UserAddressErrorKey = keyof typeof USER_ADDRESS_ERROR_REGISTRY;
