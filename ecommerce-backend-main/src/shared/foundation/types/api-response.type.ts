// src/shared/foundation/types/api-response.type.ts

/**
 * Standard success response structure
 * @property success - Always true for success responses
 * @property statusCode - HTTP status code
 * @property message - Translation key for frontend i18n (e.g., 'Auth.OtpSentSuccess')
 * @property data - Response payload
 */
export interface SuccessResponse<T = unknown> {
  success: true;
  statusCode: number;
  message?: string;
  data?: T;
}

/**
 * Standard error response structure
 * @property success - Always false for error responses
 * @property statusCode - HTTP status code
 * @property errorCode - Machine-readable error code (e.g., AUTH_INVALID_CREDENTIALS)
 * @property message - Translation key for frontend i18n (e.g., 'Auth.InvalidCredentials')
 * @property errors - Optional array of field-level errors
 */
export interface ErrorResponse {
  success: false;
  statusCode: number;
  errorCode: string;
  message: string;
  traceId?: string;
  errors?: Array<{
    field?: string | string[];
    key: string;
    message: string;
    params?: Record<string, unknown>;
  }>;
}

export type ApiResponse<T = unknown> = SuccessResponse<T> | ErrorResponse;
