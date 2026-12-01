import { createErrorFactory } from 'src/shared/foundation';

import { PROFILE_ERROR_REGISTRY } from './profile.constants';

const create = createErrorFactory(PROFILE_ERROR_REGISTRY);

export const ProfileErrors = {
  NotFound: () => create('PROFILE_NOT_FOUND'),
  IncorrectPassword: () =>
    create('INCORRECT_PASSWORD', { field: 'currentPassword' }),
  SamePassword: () => create('SAME_PASSWORD', { field: 'newPassword' }),
  InvalidLanguage: () =>
    create('INVALID_LANGUAGE', { field: 'preferredLanguageId' }),
  DeviceNotFound: () => create('DEVICE_NOT_FOUND'),
  LinkedAccountNotFound: () => create('LINKED_ACCOUNT_NOT_FOUND'),
  CannotUnlinkLastAuth: () => create('CANNOT_UNLINK_LAST_AUTH'),
  PhoneAlreadyInUse: () =>
    create('PHONE_ALREADY_IN_USE', { field: 'phoneNumber' }),
  EmailAlreadyInUse: () => create('EMAIL_ALREADY_IN_USE', { field: 'email' }),
  OtpSendFailed: () => create('OTP_SEND_FAILED'),
  InvalidOtp: () => create('INVALID_OTP', { field: 'code' }),
  SamePhone: () => create('SAME_PHONE', { field: 'phoneNumber' }),
  SameEmail: () => create('SAME_EMAIL', { field: 'email' }),
} as const;
