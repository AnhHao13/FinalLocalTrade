import { ZodIssue } from 'zod';

/**
 * Validation error item for API response
 *
 * Frontend: Chỉ cần dùng `key` để translate: t(error.key)
 * Backend: Dùng `message` để debug, `params` để biết thêm context
 */
export interface ValidationErrorItem {
  /** Field name that has error (e.g., "email", "password", "address.city") */
  field: string;
  /** i18n key for translation (e.g., "Validation.Required") - FRONTEND USE THIS */
  key: string;
  /** Original Zod error message - FOR BACKEND DEBUG ONLY */
  message: string;
  /** Additional params from Zod (e.g., { min: 6, max: 100 }) */
  params?: Record<string, unknown>;
}

/**
 * Map Zod error codes to i18n message keys
 * @see https://zod.dev/ERROR_HANDLING?id=zodissuecode
 */
const ZOD_CODE_TO_I18N_KEY: Record<string, string> = {
  invalid_type: 'Validation.InvalidType',
  invalid_literal: 'Validation.InvalidLiteral',
  custom: 'Validation.Custom',
  invalid_union: 'Validation.InvalidUnion',
  invalid_union_discriminator: 'Validation.InvalidUnionDiscriminator',
  invalid_enum_value: 'Validation.InvalidEnum',
  unrecognized_keys: 'Validation.UnrecognizedKeys',
  invalid_arguments: 'Validation.InvalidArguments',
  invalid_return_type: 'Validation.InvalidReturnType',
  invalid_date: 'Validation.InvalidDate',
  invalid_string: 'Validation.InvalidString',
  invalid_format: 'Validation.InvalidFormat',
  too_small: 'Validation.TooSmall',
  too_big: 'Validation.TooBig',
  invalid_intersection_types: 'Validation.InvalidIntersection',
  not_multiple_of: 'Validation.NotMultipleOf',
  not_finite: 'Validation.NotFinite',
  invalid_key: 'Validation.InvalidKey',
  invalid_element: 'Validation.InvalidElement',
  invalid_value: 'Validation.InvalidValue',
};

/**
 * Check if a message is an i18n key format
 * Valid formats: "Namespace.Key" (e.g., "Validation.PasswordMismatch", "Auth.InvalidOtp")
 */
export function isI18nKeyFormat(message: string): boolean {
  return /^[A-Z][a-zA-Z]*\.[A-Z][a-zA-Z]+$/.test(message);
}

/**
 * Extract params from Zod issue for additional context
 */
function extractParams(issue: ZodIssue): Record<string, unknown> | undefined {
  const params: Record<string, unknown> = {};

  // Common params across different issue types
  if ('minimum' in issue) params.min = issue.minimum;
  if ('maximum' in issue) params.max = issue.maximum;
  if ('expected' in issue) params.expected = issue.expected;
  if ('received' in issue) params.received = issue.received;
  if ('validation' in issue) params.validation = issue.validation;
  if ('options' in issue) params.options = issue.options;
  if ('multipleOf' in issue) params.multipleOf = issue.multipleOf;

  return Object.keys(params).length > 0 ? params : undefined;
}

/**
 * Get i18n key from Zod issue
 * Priority: custom i18n message > mapped Zod code > fallback
 */
function getI18nKey(issue: ZodIssue): string {
  // If message is i18n key format, use it directly (works for all codes)
  if (isI18nKeyFormat(issue.message)) {
    return issue.message;
  }

  return ZOD_CODE_TO_I18N_KEY[issue.code] || 'Validation.Invalid';
}

/**
 * Transform a single Zod issue to ValidationErrorItem
 */
export function transformZodIssue(issue: ZodIssue): ValidationErrorItem {
  const params = extractParams(issue);

  return {
    field: issue.path.join('.') || 'root',
    key: getI18nKey(issue),
    message: issue.message,
    ...(params && { params }),
  };
}

/**
 * Transform array of Zod issues to ValidationErrorItems
 */
export function transformZodErrors(issues: ZodIssue[]): ValidationErrorItem[] {
  return issues.map(transformZodIssue);
}
