import { HttpStatus } from '@nestjs/common';
import { ErrorMetadata } from 'src/shared/foundation';

export const AUTH_SUCCESS = {
  OTP_SENT: 'Auth.OtpSent',
  LOGIN: 'Auth.LoginSuccess',
  LOGOUT: 'Auth.LogoutSuccess',
  REGISTER: 'Auth.RegisterSuccess',
  REFRESH_TOKEN: 'Auth.RefreshTokenSuccess',
  GOOGLE_LOGIN: 'Auth.GoogleLoginSuccess',
  FACEBOOK_LOGIN: 'Auth.FacebookLoginSuccess',
  PHONE_OTP_SENT: 'Auth.PhoneOtpSent',
  PHONE_LOGIN: 'Auth.PhoneLoginSuccess',
  PASSWORD_RESET: 'Auth.PasswordResetSuccess',
  PASSWORD_CHANGED: 'Auth.PasswordChangedSuccess',
  TWO_FACTOR_DISABLED: 'Auth.TwoFactorDisabledSuccess',
  TWO_FACTOR_SETUP: 'Auth.TwoFactorSetupSuccess',
  TWO_FACTOR_CONFIRMED: 'Auth.TwoFactorConfirmedSuccess',
} as const;

export type AuthSuccessKey = keyof typeof AUTH_SUCCESS;

export const AUTH_ERROR_REGISTRY = {
  INVALID_CREDENTIALS: {
    errorCode: 'AUTH_INVALID_CREDENTIALS',
    messageKey: 'Auth.InvalidCredentials',
    status: HttpStatus.UNAUTHORIZED,
    description: 'Invalid email or password',
  },
  REFRESH_TOKEN_REVOKED: {
    errorCode: 'AUTH_REFRESH_TOKEN_REVOKED',
    messageKey: 'Auth.RefreshTokenRevoked',
    status: HttpStatus.UNAUTHORIZED,
    description: 'Refresh token has been revoked',
  },
  ACCOUNT_DISABLED: {
    errorCode: 'AUTH_ACCOUNT_DISABLED',
    messageKey: 'Auth.AccountDisabled',
    status: HttpStatus.FORBIDDEN,
    description: 'Your account has been disabled',
  },
  ACCOUNT_LOCKED_OUT: {
    errorCode: 'AUTH_ACCOUNT_LOCKED_OUT',
    messageKey: 'Auth.AccountLockedOut',
    status: HttpStatus.TOO_MANY_REQUESTS,
    description:
      'Account temporarily locked due to too many failed login attempts. Please try again later.',
  },
  FORBIDDEN_RESOURCE: {
    errorCode: 'AUTH_FORBIDDEN_RESOURCE',
    messageKey: 'Auth.ForbiddenResource',
    status: HttpStatus.FORBIDDEN,
    description: 'You do not have permission to access this resource',
  },
  EMAIL_ALREADY_EXISTS: {
    errorCode: 'AUTH_EMAIL_ALREADY_EXISTS',
    messageKey: 'Auth.EmailAlreadyExists',
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description: 'Email is already in use',
  },
  INVALID_OTP: {
    errorCode: 'AUTH_INVALID_OTP',
    messageKey: 'Auth.InvalidOtp',
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description: 'Invalid or expired OTP code',
  },
  OTP_EXPIRED: {
    errorCode: 'AUTH_OTP_EXPIRED',
    messageKey: 'Auth.OtpExpired',
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description: 'OTP has expired',
  },
  OTP_ALREADY_USED: {
    errorCode: 'AUTH_OTP_ALREADY_USED',
    messageKey: 'Auth.OtpAlreadyUsed',
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description: 'This OTP has already been used',
  },
  EMAIL_SEND_FAILED: {
    errorCode: 'AUTH_EMAIL_SEND_FAILED',
    messageKey: 'Auth.EmailSendFailed',
    status: HttpStatus.BAD_REQUEST,
    description: 'Failed to send OTP email',
  },
  GOOGLE_AUTH_FAILED: {
    errorCode: 'AUTH_GOOGLE_AUTH_FAILED',
    messageKey: 'Auth.GoogleAuthFailed',
    status: HttpStatus.UNAUTHORIZED,
    description: 'Google authentication failed',
  },
  GOOGLE_AUTH_UNAVAILABLE: {
    errorCode: 'AUTH_GOOGLE_AUTH_UNAVAILABLE',
    messageKey: 'Auth.GoogleAuthUnavailable',
    status: HttpStatus.SERVICE_UNAVAILABLE,
    description: 'Google authentication is not configured.',
  },
  TOTP_ALREADY_ENABLED: {
    errorCode: 'AUTH_TOTP_ALREADY_ENABLED',
    messageKey: 'Auth.TotpAlreadyEnabled',
    status: HttpStatus.BAD_REQUEST,
    description:
      'Two-factor authentication is already enabled for this account',
  },
  TOTP_NOT_ENABLED: {
    errorCode: 'AUTH_TOTP_NOT_ENABLED',
    messageKey: 'Auth.TotpNotEnabled',
    status: HttpStatus.BAD_REQUEST,
    description: 'Two-factor authentication is not enabled for this account',
  },
  TWO_FACTOR_REQUIRED: {
    errorCode: 'AUTH_2FA_CODE_REQUIRED',
    messageKey: 'Auth.TwoFactorCodeRequired',
    status: HttpStatus.BAD_REQUEST,
    description:
      'Two-factor authentication code is missing. Please provide a TOTP or backup code.',
  },
  INVALID_TOTP: {
    errorCode: 'AUTH_INVALID_TOTP',
    messageKey: 'Auth.InvalidTotp',
    status: HttpStatus.UNPROCESSABLE_ENTITY,
    description:
      'The TOTP code provided is invalid. Please check your authenticator app and try again.',
  },
  FACEBOOK_AUTH_FAILED: {
    errorCode: 'AUTH_FACEBOOK_AUTH_FAILED',
    messageKey: 'Auth.FacebookAuthFailed',
    status: HttpStatus.UNAUTHORIZED,
    description: 'Facebook authentication failed',
  },
  FACEBOOK_AUTH_UNAVAILABLE: {
    errorCode: 'AUTH_FACEBOOK_AUTH_UNAVAILABLE',
    messageKey: 'Auth.FacebookAuthUnavailable',
    status: HttpStatus.SERVICE_UNAVAILABLE,
    description: 'Facebook authentication is not configured.',
  },
  PHONE_NOT_FOUND: {
    errorCode: 'AUTH_PHONE_NOT_FOUND',
    messageKey: 'Auth.PhoneNotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'No account associated with this phone number',
  },
  SMS_SEND_FAILED: {
    errorCode: 'AUTH_SMS_SEND_FAILED',
    messageKey: 'Auth.SmsSendFailed',
    status: HttpStatus.BAD_REQUEST,
    description: 'Failed to send SMS verification code',
  },
  SOCIAL_ACCOUNT_ALREADY_LINKED: {
    errorCode: 'AUTH_SOCIAL_ALREADY_LINKED',
    messageKey: 'Auth.SocialAccountAlreadyLinked',
    status: HttpStatus.CONFLICT,
    description: 'This social account is already linked to another user',
  },
  PHONE_ALREADY_LINKED: {
    errorCode: 'AUTH_PHONE_ALREADY_LINKED',
    messageKey: 'Auth.PhoneAlreadyLinked',
    status: HttpStatus.CONFLICT,
    description: 'This phone number is already linked to another account',
  },
  ACCESS_TOKEN_MISSING: {
    errorCode: 'AUTH_ACCESS_TOKEN_MISSING',
    messageKey: 'Auth.AccessTokenMissing',
    status: HttpStatus.UNAUTHORIZED,
    description: 'Access token is missing.',
  },
  INVALID_ACCESS_TOKEN: {
    errorCode: 'AUTH_INVALID_ACCESS_TOKEN',
    messageKey: 'Auth.InvalidAccessToken',
    status: HttpStatus.UNAUTHORIZED,
    description: 'Access token is invalid or expired.',
  },
  INVALID_API_KEY: {
    errorCode: 'AUTH_INVALID_API_KEY',
    messageKey: 'Auth.InvalidApiKey',
    status: HttpStatus.UNAUTHORIZED,
    description: 'API key is invalid.',
  },
  AUTHENTICATION_FAILED: {
    errorCode: 'AUTH_AUTHENTICATION_FAILED',
    messageKey: 'Auth.AuthenticationFailed',
    status: HttpStatus.UNAUTHORIZED,
    description: 'Authentication failed.',
  },
  NO_VALID_AUTHENTICATION: {
    errorCode: 'AUTH_NO_VALID_AUTHENTICATION',
    messageKey: 'Auth.NoValidAuthentication',
    status: HttpStatus.UNAUTHORIZED,
    description: 'No valid authentication provided.',
  },
  UNSUPPORTED_AUTH_METHOD: {
    errorCode: 'AUTH_UNSUPPORTED_AUTH_METHOD',
    messageKey: 'Auth.UnsupportedAuthMethod',
    status: HttpStatus.UNAUTHORIZED,
    description: 'Unsupported authentication method.',
  },
  CLIENT_ROLE_NOT_FOUND: {
    errorCode: 'AUTH_CLIENT_ROLE_NOT_FOUND',
    messageKey: 'Auth.ClientRoleNotFound',
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Client role is missing in database.',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type AuthErrorKey = keyof typeof AUTH_ERROR_REGISTRY;
