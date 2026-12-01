import { createErrorFactory } from 'src/shared/foundation';

import { ROLE_ERROR_REGISTRY } from './role.constants';

const create = createErrorFactory(ROLE_ERROR_REGISTRY);

export const RoleErrors = {
  NotFound: () => create('ROLE_NOT_FOUND', { field: 'id' }),
  AlreadyExists: () => create('ROLE_ALREADY_EXISTS', { field: 'name' }),
  IsBaseRole: () => create('ROLE_IS_BASE'),
  Inactive: () => create('ROLE_INACTIVE'),
  HasUsers: () => create('ROLE_HAS_USERS'),
  PermissionNotFound: () =>
    create('PERMISSION_NOT_FOUND', { field: 'permissionIds' }),
} as const;
