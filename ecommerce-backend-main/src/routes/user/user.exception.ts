import { createErrorFactory } from 'src/shared/foundation';

import { USER_ERROR_REGISTRY } from './user.constants';

const create = createErrorFactory(USER_ERROR_REGISTRY);

export const UserErrors = {
  NotFound: () => create('USER_NOT_FOUND', { field: 'id' }),
  AlreadyExists: () => create('USER_ALREADY_EXISTS', { field: 'email' }),
  Blocked: () => create('USER_BLOCKED'),
  CannotDeleteSelf: () => create('CANNOT_DELETE_SELF'),
  CannotUpdateSelfRole: () =>
    create('CANNOT_UPDATE_SELF_ROLE', { field: 'roleId' }),
  InvalidRole: () => create('INVALID_ROLE', { field: 'roleId' }),
  CannotModifyAdmin: () => create('CANNOT_MODIFY_ADMIN'),
  CannotAssignAdminRole: () =>
    create('CANNOT_ASSIGN_ADMIN_ROLE', { field: 'roleId' }),
  PhoneAlreadyExists: () =>
    create('USER_PHONE_ALREADY_EXISTS', { field: 'phoneNumber' }),
} as const;
