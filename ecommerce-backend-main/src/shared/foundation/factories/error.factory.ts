import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  NotFoundException,
  ServiceUnavailableException,
  UnauthorizedException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { ErrorMetadata, ErrorOptions } from '../types/error-options.type';

/**
 * Generic domain error factory — eliminates duplicated `createXxxError` functions.
 *
 * Usage per module:
 * ```ts
 * const create = createErrorFactory(PERMISSION_ERROR_REGISTRY);
 * export const PermissionErrors = {
 *   NotFound: () => create('NotFoundPermission', { field: 'id' }),
 * };
 * ```
 */
export function createErrorFactory<
  TRegistry extends Record<string, ErrorMetadata>,
>(registry: TRegistry) {
  return function createError(
    key: keyof TRegistry & string,
    options?: ErrorOptions,
  ): HttpException {
    const { errorCode, messageKey, status, description } = registry[key];

    const errors = options?.field
      ? (Array.isArray(options.field) ? options.field : [options.field]).map(
          (field) => ({
            field,
            key: messageKey,
            message: description,
          }),
        )
      : undefined;

    const payload = {
      success: false,
      statusCode: status,
      errorCode,
      message: messageKey,
      ...(errors && { errors }),
    };

    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return new BadRequestException(payload);
      case HttpStatus.UNAUTHORIZED:
        return new UnauthorizedException(payload);
      case HttpStatus.FORBIDDEN:
        return new ForbiddenException(payload);
      case HttpStatus.NOT_FOUND:
        return new NotFoundException(payload);
      case HttpStatus.CONFLICT:
        return new ConflictException(payload);
      case HttpStatus.UNPROCESSABLE_ENTITY:
        return new UnprocessableEntityException(payload);
      case HttpStatus.TOO_MANY_REQUESTS:
        return new HttpException(payload, status);
      case HttpStatus.SERVICE_UNAVAILABLE:
        return new ServiceUnavailableException(payload);
      default:
        return new HttpException(payload, status);
    }
  };
}
