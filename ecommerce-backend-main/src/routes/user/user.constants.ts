import { HttpStatus } from '@nestjs/common';

import { ErrorMetadata } from 'src/shared/foundation';

export const USER_SUCCESS = {
  CREATE_SUCCESS: 'User.CreateSuccess',
  QUICK_CREATE_SUCCESS: 'User.QuickCreateSuccess',
  UPDATE_SUCCESS: 'User.UpdateSuccess',
  DELETE_SUCCESS: 'User.DeleteSuccess',
} as const;

export type UserSuccessKey = keyof typeof USER_SUCCESS;

export const USER_ERROR_REGISTRY = {
  USER_NOT_FOUND: {
    errorCode: 'USER_NOT_FOUND',
    messageKey: 'User.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'The specified user was not found.',
  },
  USER_ALREADY_EXISTS: {
    errorCode: 'USER_ALREADY_EXISTS',
    messageKey: 'User.AlreadyExists',
    status: HttpStatus.CONFLICT,
    description: 'A user with this email already exists.',
  },
  USER_BLOCKED: {
    errorCode: 'USER_BLOCKED',
    messageKey: 'User.Blocked',
    status: HttpStatus.FORBIDDEN,
    description: 'This user account has been blocked.',
  },
  CANNOT_DELETE_SELF: {
    errorCode: 'USER_CANNOT_DELETE_SELF',
    messageKey: 'User.CannotDeleteSelf',
    status: HttpStatus.FORBIDDEN,
    description: 'You cannot delete your own account.',
  },
  CANNOT_UPDATE_SELF_ROLE: {
    errorCode: 'USER_CANNOT_UPDATE_SELF_ROLE',
    messageKey: 'User.CannotUpdateSelfRole',
    status: HttpStatus.FORBIDDEN,
    description: 'You cannot change your own role.',
  },
  INVALID_ROLE: {
    errorCode: 'USER_INVALID_ROLE',
    messageKey: 'User.InvalidRole',
    status: HttpStatus.BAD_REQUEST,
    description: 'The specified role does not exist or is inactive.',
  },
  CANNOT_MODIFY_ADMIN: {
    errorCode: 'USER_CANNOT_MODIFY_ADMIN',
    messageKey: 'User.CannotModifyAdmin',
    status: HttpStatus.FORBIDDEN,
    description: 'You cannot modify or delete an admin account.',
  },
  CANNOT_ASSIGN_ADMIN_ROLE: {
    errorCode: 'USER_CANNOT_ASSIGN_ADMIN_ROLE',
    messageKey: 'User.CannotAssignAdminRole',
    status: HttpStatus.FORBIDDEN,
    description: 'You cannot assign the admin role to a user.',
  },
  USER_PHONE_ALREADY_EXISTS: {
    errorCode: 'USER_PHONE_ALREADY_EXISTS',
    messageKey: 'User.PhoneAlreadyExists',
    status: HttpStatus.CONFLICT,
    description: 'A user with this phone number already exists.',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type UserErrorKey = keyof typeof USER_ERROR_REGISTRY;
