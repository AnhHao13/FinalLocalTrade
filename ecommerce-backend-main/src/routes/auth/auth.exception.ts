import { createErrorFactory } from 'src/shared/foundation';
import { AUTH_ERROR_REGISTRY } from './auth.constants';

const create = createErrorFactory(AUTH_ERROR_REGISTRY);

export const AuthErrors = {
  InvalidCredentials: () => create('INVALID_CREDENTIALS'),
  RefreshTokenRevoked: () => create('REFRESH_TOKEN_REVOKED'),
  AccountDisabled: () => create('ACCOUNT_DISABLED'),
  AccountLockedOut: () => create('ACCOUNT_LOCKED_OUT'),
  ForbiddenResource: () => create('FORBIDDEN_RESOURCE'),
  EmailAlreadyExists: () => create('EMAIL_ALREADY_EXISTS', { field: 'email' }),
  InvalidOtp: () => create('INVALID_OTP', { field: 'code' }),
  OtpExpired: () => create('OTP_EXPIRED', { field: 'code' }),
  OtpAlreadyUsed: () => create('OTP_ALREADY_USED', { field: 'code' }),
  EmailSendFailed: () => create('EMAIL_SEND_FAILED'),
  GoogleAuthFailed: () => create('GOOGLE_AUTH_FAILED'),
  GoogleAuthUnavailable: () => create('GOOGLE_AUTH_UNAVAILABLE'),
  FacebookAuthFailed: () => create('FACEBOOK_AUTH_FAILED'),
  FacebookAuthUnavailable: () => create('FACEBOOK_AUTH_UNAVAILABLE'),
  PhoneNotFound: () => create('PHONE_NOT_FOUND', { field: 'phoneNumber' }),
  SmsSendFailed: () => create('SMS_SEND_FAILED'),
  SocialAccountAlreadyLinked: () => create('SOCIAL_ACCOUNT_ALREADY_LINKED'),
  PhoneAlreadyLinked: () =>
    create('PHONE_ALREADY_LINKED', { field: 'phoneNumber' }),
  EmailNotFound: () => create('INVALID_CREDENTIALS', { field: 'email' }),
  TOTPAlreadyEnabled: () =>
    create('TOTP_ALREADY_ENABLED', { field: 'totpCode' }),
  TOTPNotEnabled: () => create('TOTP_NOT_ENABLED', { field: 'totpCode' }),
  InvalidTOTPCode: () => create('INVALID_TOTP', { field: 'totpCode' }),
  TwoFactorCodeRequired: () =>
    create('TWO_FACTOR_REQUIRED', { field: ['totpCode', 'code'] }),
  AccessTokenMissing: () => create('ACCESS_TOKEN_MISSING'),
  InvalidAccessToken: () => create('INVALID_ACCESS_TOKEN'),
  InvalidApiKey: () => create('INVALID_API_KEY'),
  AuthenticationFailed: () => create('AUTHENTICATION_FAILED'),
  NoValidAuthentication: () => create('NO_VALID_AUTHENTICATION'),
  UnsupportedAuthMethod: () => create('UNSUPPORTED_AUTH_METHOD'),
  ClientRoleNotFound: () => create('CLIENT_ROLE_NOT_FOUND'),
} as const;
