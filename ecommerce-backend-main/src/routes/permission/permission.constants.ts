import { HttpStatus } from '@nestjs/common';

import { ErrorMetadata } from 'src/shared/foundation';

export const PERMISSION_SUCCESS = {
  CREATE_SUCCESS: 'Permission.CreateSuccess',
  UPDATE_SUCCESS: 'Permission.UpdateSuccess',
  DELETE_SUCCESS: 'Permission.DeleteSuccess',
} as const;

export type PermissionSuccessKey = keyof typeof PERMISSION_SUCCESS;

export const PERMISSION_ERROR_REGISTRY = {
  NotFoundPermission: {
    errorCode: 'PERMISSION_NOT_FOUND',
    messageKey: 'Permission.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'The specified permission was not found.',
  },
  PermissionAlreadyExists: {
    errorCode: 'PERMISSION_ALREADY_EXISTS',
    messageKey: 'Permission.AlreadyExists',
    status: HttpStatus.CONFLICT,
    description: 'The permission already exists.',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type PermissionErrorKey = keyof typeof PERMISSION_ERROR_REGISTRY;
