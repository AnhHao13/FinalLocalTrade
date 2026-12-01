import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Response, Request } from 'express';
import type { ErrorResponse } from '../../foundation/types/api-response.type';
import { GENERAL_ERROR } from '../../foundation/constants/errors';
import { ZodSerializationException } from 'nestjs-zod';
import { ZodError } from 'zod';
import { resolveTraceId } from '../../foundation/helpers';
import { envConfig } from '../../platform/config';

/**
 * HTTP status to error mapping
 */
const ERROR_MAP: Record<number, { code: string; message: string }> = {
  [HttpStatus.BAD_REQUEST]: GENERAL_ERROR.BAD_REQUEST,
  [HttpStatus.NOT_FOUND]: GENERAL_ERROR.NOT_FOUND,
  [HttpStatus.FORBIDDEN]: GENERAL_ERROR.FORBIDDEN,
  [HttpStatus.UNAUTHORIZED]: GENERAL_ERROR.UNAUTHORIZED,
  [HttpStatus.TOO_MANY_REQUESTS]: GENERAL_ERROR.TOO_MANY_REQUEST,
};

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();
    const traceId = resolveTraceId(request);

    response.setHeader('X-Correlation-ID', traceId);

    const { status, errorResponse } = this.buildErrorResponse(
      exception,
      traceId,
    );

    this.logError(exception, request, status);

    response.status(status).json(errorResponse);
  }

  private buildErrorResponse(
    exception: unknown,
    traceId: string,
  ): {
    status: number;
    errorResponse: ErrorResponse;
  } {
    // Handle ZodSerializationException - return clean error
    if (exception instanceof ZodSerializationException) {
      return {
        status: HttpStatus.INTERNAL_SERVER_ERROR,
        errorResponse: {
          success: false,
          statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
          errorCode: GENERAL_ERROR.INTERNAL_ERROR.code,
          message: GENERAL_ERROR.INTERNAL_ERROR.message,
          traceId,
        },
      };
    }

    // Handle non-HTTP exceptions
    if (!(exception instanceof HttpException)) {
      return this.handleUnexpectedError(exception, traceId);
    }

    const status = exception.getStatus();
    const exceptionResponse = exception.getResponse();

    if (this.isStandardizedResponse(exceptionResponse)) {
      return { status, errorResponse: { ...exceptionResponse, traceId } };
    }

    return this.wrapHttpException(status, exceptionResponse, traceId);
  }

  private isStandardizedResponse(response: unknown): response is ErrorResponse {
    if (typeof response !== 'object' || response === null) return false;

    const obj = response as Record<string, unknown>;
    return (
      obj.success === false &&
      typeof obj.statusCode === 'number' &&
      typeof obj.errorCode === 'string' &&
      typeof obj.message === 'string'
    );
  }

  private handleUnexpectedError(
    exception: unknown,
    traceId: string,
  ): {
    status: number;
    errorResponse: ErrorResponse;
  } {
    const isProduction = envConfig.NODE_ENV === 'production';

    return {
      status: HttpStatus.INTERNAL_SERVER_ERROR,
      errorResponse: {
        success: false,
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        errorCode: GENERAL_ERROR.INTERNAL_ERROR.code,
        message: GENERAL_ERROR.INTERNAL_ERROR.message,
        traceId,
        ...(isProduction
          ? {}
          : {
              debug: {
                name:
                  exception instanceof Error ? exception.name : 'UnknownError',
                message:
                  exception instanceof Error
                    ? exception.message
                    : String(exception),
              },
            }),
      },
    };
  }

  private wrapHttpException(
    status: number,
    exceptionResponse: string | object,
    traceId: string,
  ): {
    status: number;
    errorResponse: ErrorResponse;
  } {
    const { code, message } = ERROR_MAP[status] ?? GENERAL_ERROR.INTERNAL_ERROR;

    const errors = Array.isArray(exceptionResponse)
      ? exceptionResponse
      : undefined;

    const customMessage =
      typeof exceptionResponse === 'object' && 'message' in exceptionResponse
        ? (exceptionResponse as { message: string }).message
        : typeof exceptionResponse === 'string'
          ? exceptionResponse
          : undefined;

    return {
      status,
      errorResponse: {
        success: false,
        statusCode: status,
        errorCode: code,
        message: customMessage || message,
        traceId,
        ...(errors && { errors }),
      },
    };
  }

  private logError(exception: unknown, request: Request, status: number): void {
    const context = `${request.method} ${request.url}`;

    if (exception instanceof ZodSerializationException) {
      const zodError = exception.getZodError() as ZodError;

      const issuesJson = JSON.stringify(zodError.issues, null, 2);
      this.logger.error(
        `Response validation failed: ${context}\nissues: ${issuesJson}`,
      );

      return;
    }

    if (status >= 500) {
      this.logger.error(
        `Server Error: ${context} - Status: ${status}`,
        exception instanceof Error ? exception.stack : String(exception),
      );
    } else if (status >= 400) {
      const message =
        exception instanceof HttpException
          ? exception.message
          : String(exception);
      this.logger.warn(
        `Client Error: ${context} - Status: ${status} - ${message}`,
      );
    }
  }
}
