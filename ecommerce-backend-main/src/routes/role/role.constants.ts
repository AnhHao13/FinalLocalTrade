import { HttpStatus } from '@nestjs/common';

import { ErrorMetadata } from 'src/shared/foundation';

export const ROLE_SUCCESS = {
  CREATE_SUCCESS: 'Role.CreateSuccess',
  UPDATE_SUCCESS: 'Role.UpdateSuccess',
  DELETE_SUCCESS: 'Role.DeleteSuccess',
  PERMISSIONS_UPDATED: 'Role.PermissionsUpdated',
} as const;

export type RoleSuccessKey = keyof typeof ROLE_SUCCESS;

export const ROLE_ERROR_REGISTRY = {
  ROLE_NOT_FOUND: {
    errorCode: 'ROLE_NOT_FOUND',
    messageKey: 'Role.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'The specified role was not found.',
  },
  ROLE_ALREADY_EXISTS: {
    errorCode: 'ROLE_ALREADY_EXISTS',
    messageKey: 'Role.AlreadyExists',
    status: HttpStatus.CONFLICT,
    description: 'A role with this name already exists.',
  },
  ROLE_IS_BASE: {
    errorCode: 'ROLE_IS_BASE',
    messageKey: 'Role.IsBaseRole',
    status: HttpStatus.FORBIDDEN,
    description: 'Cannot modify or delete a base system role.',
  },
  ROLE_INACTIVE: {
    errorCode: 'ROLE_INACTIVE',
    messageKey: 'Role.Inactive',
    status: HttpStatus.FORBIDDEN,
    description: 'The role is currently deactivated.',
  },
  ROLE_HAS_USERS: {
    errorCode: 'ROLE_HAS_USERS',
    messageKey: 'Role.HasUsers',
    status: HttpStatus.CONFLICT,
    description: 'Cannot delete a role that still has assigned users.',
  },
  PERMISSION_NOT_FOUND: {
    errorCode: 'ROLE_PERMISSION_NOT_FOUND',
    messageKey: 'Role.PermissionNotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'One or more permissions were not found.',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type RoleErrorKey = keyof typeof ROLE_ERROR_REGISTRY;
