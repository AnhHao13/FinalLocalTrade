import { UnprocessableEntityException } from '@nestjs/common';
import { createZodValidationPipe } from 'nestjs-zod';
import { ZodError } from 'zod';

import { VALIDATION_ERROR } from '../../foundation/constants/errors';
import { transformZodErrors } from '../../foundation/utils/zod-error.util';

/**
 * Custom Zod validation pipe that transforms Zod errors to i18n-friendly format
 *
 * Response format:
 * {
 *   "success": false,
 *   "statusCode": 422,
 *   "errorCode": "VALIDATION_FAILED",
 *   "message": "Validation.Failed",
 *   "errors": [
 *     { "field": "email", "key": "Validation.InvalidEmail" },
 *     { "field": "password", "key": "Validation.TooSmall", "params": { "min": 6 } }
 *   ]
 * }
 *
 * Frontend usage:
 * errors.forEach(err => {
 *   const msg = t(err.key, err.params); // i18next with interpolation
 *   setFieldError(err.field, msg);
 * });
 */
export const CustomZodValidationPipe = createZodValidationPipe({
  createValidationException: (error: unknown) => {
    const issues = error instanceof ZodError ? error.issues : [];

    return new UnprocessableEntityException({
      success: false,
      statusCode: 422,
      errorCode: VALIDATION_ERROR.FAILED.code,
      message: VALIDATION_ERROR.FAILED.message,
      errors: transformZodErrors(issues),
    });
  },
});
