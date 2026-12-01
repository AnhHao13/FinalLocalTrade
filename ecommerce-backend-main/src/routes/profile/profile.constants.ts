import { HttpStatus } from '@nestjs/common';

import { ErrorMetadata } from 'src/shared/foundation';

export const PROFILE_SUCCESS = {
  UPDATE_SUCCESS: 'Profile.UpdateSuccess',
  PASSWORD_CHANGED: 'Profile.PasswordChanged',
  DEVICE_REVOKED: 'Profile.DeviceRevoked',
  ALL_DEVICES_REVOKED: 'Profile.AllDevicesRevoked',
  ACCOUNT_UNLINKED: 'Profile.AccountUnlinked',
  PHONE_OTP_SENT: 'Profile.PhoneOtpSent',
  PHONE_CHANGED: 'Profile.PhoneChanged',
  EMAIL_OTP_SENT: 'Profile.EmailOtpSent',
  EMAIL_CHANGED: 'Profile.EmailChanged',
} as const;

export type ProfileSuccessKey = keyof typeof PROFILE_SUCCESS;

export const PROFILE_ERROR_REGISTRY = {
  PROFILE_NOT_FOUND: {
    errorCode: 'PROFILE_NOT_FOUND',
    messageKey: 'Profile.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'User profile not found.',
  },
  INCORRECT_PASSWORD: {
    errorCode: 'PROFILE_INCORRECT_PASSWORD',
    messageKey: 'Profile.IncorrectPassword',
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description: 'Current password is incorrect.',
  },
  SAME_PASSWORD: {
    errorCode: 'PROFILE_SAME_PASSWORD',
    messageKey: 'Profile.SamePassword',
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description: 'New password must be different from current password.',
  },
  INVALID_LANGUAGE: {
    errorCode: 'PROFILE_INVALID_LANGUAGE',
    messageKey: 'Profile.InvalidLanguage',
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description: 'The specified preferred language does not exist.',
  },
  DEVICE_NOT_FOUND: {
    errorCode: 'PROFILE_DEVICE_NOT_FOUND',
    messageKey: 'Profile.DeviceNotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Device not found or does not belong to user.',
  },
  LINKED_ACCOUNT_NOT_FOUND: {
    errorCode: 'PROFILE_LINKED_ACCOUNT_NOT_FOUND',
    messageKey: 'Profile.LinkedAccountNotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Linked social account not found.',
  },
  CANNOT_UNLINK_LAST_AUTH: {
    errorCode: 'PROFILE_CANNOT_UNLINK_LAST_AUTH',
    messageKey: 'Profile.CannotUnlinkLastAuth',
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description:
      'Cannot unlink the last authentication method. Link another method first.',
  },
  PHONE_ALREADY_IN_USE: {
    errorCode: 'PROFILE_PHONE_ALREADY_IN_USE',
    messageKey: 'Profile.PhoneAlreadyInUse',
    status: HttpStatus.CONFLICT,
    description: 'This phone number is already linked to another account.',
  },
  EMAIL_ALREADY_IN_USE: {
    errorCode: 'PROFILE_EMAIL_ALREADY_IN_USE',
    messageKey: 'Profile.EmailAlreadyInUse',
    status: HttpStatus.CONFLICT,
    description: 'This email is already linked to another account.',
  },
  OTP_SEND_FAILED: {
    errorCode: 'PROFILE_OTP_SEND_FAILED',
    messageKey: 'Profile.OtpSendFailed',
    status: HttpStatus.SERVICE_UNAVAILABLE,
    description: 'Failed to send OTP for verification.',
  },
  INVALID_OTP: {
    errorCode: 'PROFILE_INVALID_OTP',
    messageKey: 'Profile.InvalidOtp',
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description: 'Invalid or expired OTP code.',
  },
  SAME_PHONE: {
    errorCode: 'PROFILE_SAME_PHONE',
    messageKey: 'Profile.SamePhone',
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description: 'New phone number is the same as current one.',
  },
  SAME_EMAIL: {
    errorCode: 'PROFILE_SAME_EMAIL',
    messageKey: 'Profile.SameEmail',
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description: 'New email is the same as current one.',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type ProfileErrorKey = keyof typeof PROFILE_ERROR_REGISTRY;
