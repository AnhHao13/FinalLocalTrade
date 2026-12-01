import { createErrorFactory } from 'src/shared/foundation';

import { USER_ADDRESS_ERROR_REGISTRY } from './user-address.constants';

const create = createErrorFactory(USER_ADDRESS_ERROR_REGISTRY);

export const UserAddressErrors = {
  NotFound: () => create('ADDRESS_NOT_FOUND'),
  LimitReached: () => create('ADDRESS_LIMIT_REACHED'),
  CannotDeleteDefault: () => create('CANNOT_DELETE_DEFAULT'),
  CannotUnsetDefault: () => create('CANNOT_UNSET_DEFAULT'),
} as const;
