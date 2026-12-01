export const REQUEST_USER_KEY = 'user';

export const authConfig = {
  ACCESS_TOKEN_EXPIRY: '15m',
  REFRESH_TOKEN_EXPIRY: '7d',
  OTP_EXPIRY: '5m',
  MAX_LOGIN_ATTEMPTS: 5,
  LOCKOUT_DURATION_SECONDS: 900,
} as const;

export const AuthMethod = {
  BEARER: 'Bearer',
  NONE: 'None',
  API_KEY: 'ApiKey',
} as const;
export type AuthMethod = (typeof AuthMethod)[keyof typeof AuthMethod];

export const GuardCondition = {
  AND: 'and',
  OR: 'or',
} as const;
export type GuardCondition =
  (typeof GuardCondition)[keyof typeof GuardCondition];

export const UserStatus = {
  ACTIVE: 'ACTIVE',
  INACTIVE: 'INACTIVE',
  BLOCKED: 'BLOCKED',
} as const;
export type UserStatus = (typeof UserStatus)[keyof typeof UserStatus];

export const TypeOfVerificationCode = {
  REGISTER: 'REGISTER',
  FORGOT_PASSWORD: 'FORGOT_PASSWORD',
  LOGIN: 'LOGIN',
  DISABLE_2FA: 'DISABLE_2FA',
  PHONE_LOGIN: 'PHONE_LOGIN',
} as const;
export type TypeOfVerificationCode =
  (typeof TypeOfVerificationCode)[keyof typeof TypeOfVerificationCode];

export const SocialProvider = {
  GOOGLE: 'GOOGLE',
  FACEBOOK: 'FACEBOOK',
} as const;
export type SocialProvider =
  (typeof SocialProvider)[keyof typeof SocialProvider];

export const Gender = {
  MALE: 'MALE',
  FEMALE: 'FEMALE',
  OTHER: 'OTHER',
} as const;
export type Gender = (typeof Gender)[keyof typeof Gender];

export const AddressType = {
  HOME: 'HOME',
  OFFICE: 'OFFICE',
  BILLING: 'BILLING',
  OTHER: 'OTHER',
} as const;
export type AddressType = (typeof AddressType)[keyof typeof AddressType];

/** Maximum number of addresses a user can have */
export const MAX_USER_ADDRESSES = 10;

/** Placeholder email domains for auto-created accounts without a real email */
export const PLACEHOLDER_EMAIL = {
  PHONE_DOMAIN: '@phone.local',
  SOCIAL_DOMAIN: '@social.local',
  /** Build a placeholder email for phone-only users */
  forPhone: (phone: string) =>
    `phone_${phone.replace(/\+/g, '')}${PLACEHOLDER_EMAIL.PHONE_DOMAIN}`,
  /** Build a placeholder email for social-only users (no email from provider) */
  forSocial: (provider: string, providerId: string) =>
    `${provider.toLowerCase()}_${providerId}${PLACEHOLDER_EMAIL.SOCIAL_DOMAIN}`,
  /** Check if an email is a phone placeholder */
  isPhonePlaceholder: (email: string) =>
    email.endsWith(PLACEHOLDER_EMAIL.PHONE_DOMAIN),
} as const;
