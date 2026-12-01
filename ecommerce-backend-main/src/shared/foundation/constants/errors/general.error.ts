/**
 * General error codes and message keys
 *
 * Usage:
 *   throw new HttpException(GENERAL_ERROR.NOT_FOUND, HttpStatus.NOT_FOUND);
 *
 * Frontend i18n:
 *   t(response.message) -> t('General.NotFound') -> 'Không tìm thấy tài nguyên'
 */
export const GENERAL_ERROR = {
  BAD_REQUEST: {
    code: 'GENERAL_BAD_REQUEST',
    message: 'General.BadRequest',
  },
  NOT_FOUND: {
    code: 'GENERAL_NOT_FOUND',
    message: 'General.NotFound',
  },
  FORBIDDEN: {
    code: 'GENERAL_FORBIDDEN',
    message: 'General.Forbidden',
  },
  UNAUTHORIZED: {
    code: 'GENERAL_UNAUTHORIZED',
    message: 'General.Unauthorized',
  },
  INTERNAL_ERROR: {
    code: 'GENERAL_INTERNAL_ERROR',
    message: 'General.InternalError',
  },
  RATE_LIMIT_EXCEEDED: {
    code: 'GENERAL_RATE_LIMIT_EXCEEDED',
    message: 'General.RateLimitExceeded',
  },
  TOO_MANY_REQUEST: {
    code: 'GENERAL_TOO_MANY_REQUEST',
    message: 'General.TooManyRequest',
  },
} as const;

export type GeneralErrorKey = keyof typeof GENERAL_ERROR;
