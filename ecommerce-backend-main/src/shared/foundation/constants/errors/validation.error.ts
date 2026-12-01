/**
 * Validation error codes and message keys
 *
 * These match Zod error codes mapped to i18n keys
 * Frontend i18n: t(error.key) -> t('Validation.PasswordMismatch')
 *
 * Usage in Zod schema with custom .refine():
 * .refine((data) => data.password === data.confirmPassword, {
 *   message: 'Validation.PasswordMismatch', // Use i18n key format!
 *   path: ['confirmPassword'],
 * })
 */
export const VALIDATION_ERROR = {
  // General validation errors
  FAILED: {
    code: 'VALIDATION_FAILED',
    message: 'Validation.Failed',
  },
  INVALID: {
    code: 'VALIDATION_INVALID',
    message: 'Validation.Invalid',
  },

  // Zod error codes mapped
  INVALID_TYPE: {
    code: 'VALIDATION_INVALID_TYPE',
    message: 'Validation.InvalidType',
  },
  INVALID_LITERAL: {
    code: 'VALIDATION_INVALID_LITERAL',
    message: 'Validation.InvalidLiteral',
  },
  CUSTOM: {
    code: 'VALIDATION_CUSTOM',
    message: 'Validation.Custom',
  },
  INVALID_UNION: {
    code: 'VALIDATION_INVALID_UNION',
    message: 'Validation.InvalidUnion',
  },
  INVALID_UNION_DISCRIMINATOR: {
    code: 'VALIDATION_INVALID_UNION_DISCRIMINATOR',
    message: 'Validation.InvalidUnionDiscriminator',
  },
  INVALID_ENUM: {
    code: 'VALIDATION_INVALID_ENUM',
    message: 'Validation.InvalidEnum',
  },
  UNRECOGNIZED_KEYS: {
    code: 'VALIDATION_UNRECOGNIZED_KEYS',
    message: 'Validation.UnrecognizedKeys',
  },
  INVALID_ARGUMENTS: {
    code: 'VALIDATION_INVALID_ARGUMENTS',
    message: 'Validation.InvalidArguments',
  },
  INVALID_RETURN_TYPE: {
    code: 'VALIDATION_INVALID_RETURN_TYPE',
    message: 'Validation.InvalidReturnType',
  },
  INVALID_DATE: {
    code: 'VALIDATION_INVALID_DATE',
    message: 'Validation.InvalidDate',
  },
  INVALID_STRING: {
    code: 'VALIDATION_INVALID_STRING',
    message: 'Validation.InvalidString',
  },
  TOO_SMALL: {
    code: 'VALIDATION_TOO_SMALL',
    message: 'Validation.TooSmall',
  },
  TOO_BIG: {
    code: 'VALIDATION_TOO_BIG',
    message: 'Validation.TooBig',
  },
  INVALID_INTERSECTION: {
    code: 'VALIDATION_INVALID_INTERSECTION',
    message: 'Validation.InvalidIntersection',
  },
  NOT_MULTIPLE_OF: {
    code: 'VALIDATION_NOT_MULTIPLE_OF',
    message: 'Validation.NotMultipleOf',
  },
  NOT_FINITE: {
    code: 'VALIDATION_NOT_FINITE',
    message: 'Validation.NotFinite',
  },

  // Common field-specific errors
  REQUIRED: {
    code: 'VALIDATION_REQUIRED',
    message: 'Validation.Required',
  },
  INVALID_EMAIL: {
    code: 'VALIDATION_INVALID_EMAIL',
    message: 'Validation.InvalidEmail',
  },
  INVALID_FORMAT: {
    code: 'VALIDATION_INVALID_FORMAT',
    message: 'Validation.InvalidFormat',
  },
  PASSWORD_TOO_WEAK: {
    code: 'VALIDATION_PASSWORD_TOO_WEAK',
    message: 'Validation.PasswordTooWeak',
  },
  PASSWORD_MISMATCH: {
    code: 'VALIDATION_PASSWORD_MISMATCH',
    message: 'Validation.PasswordMismatch',
  },
  INVALID_PHONE: {
    code: 'VALIDATION_INVALID_PHONE',
    message: 'Validation.InvalidPhone',
  },
} as const;

export type ValidationErrorKey = keyof typeof VALIDATION_ERROR;
