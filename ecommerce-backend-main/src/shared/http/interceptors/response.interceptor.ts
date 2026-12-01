import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import type { ApiResponse } from '../../foundation/types/api-response.type';
import { GENERAL_SUCCESS } from '../../foundation/constants/success';
import {
  RESPONSE_MESSAGE_KEY,
  SKIP_RESPONSE_TRANSFORM_KEY,
} from '../decorators';
import { resolveTraceId } from '../../foundation/helpers';

const STATUS_MESSAGE_MAP: Readonly<Record<number, string>> = {
  200: GENERAL_SUCCESS.OK,
  201: GENERAL_SUCCESS.CREATED,
  204: GENERAL_SUCCESS.NO_CONTENT,
};

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<
  T,
  ApiResponse<T>
> {
  constructor(private readonly reflector: Reflector) {}

  intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Observable<ApiResponse<T>> {
    const http = context.switchToHttp();
    const request = http.getRequest();
    const response = http.getResponse();
    const { statusCode } = response;
    const traceId = resolveTraceId(request);

    response.setHeader('X-Correlation-ID', traceId);

    const shouldSkipTransform = this.reflector.get<boolean>(
      SKIP_RESPONSE_TRANSFORM_KEY,
      context.getHandler(),
    );

    if (shouldSkipTransform) {
      return next.handle() as Observable<ApiResponse<T>>;
    }

    const customMessage = this.reflector.get<string>(
      RESPONSE_MESSAGE_KEY,
      context.getHandler(),
    );

    return next
      .handle()
      .pipe(map((data) => this.formatResponse(data, statusCode, customMessage)));
  }

  private formatResponse(
    data: unknown,
    statusCode: number,
    customMessage?: string,
  ): ApiResponse<T> {
    if (this.isAlreadyFormatted(data)) {
      return data;
    }

    const message = this.resolveMessage(data, statusCode, customMessage);

    return {
      success: true,
      statusCode,
      message,
      ...(data != null && !this.isMessageOnly(data) && { data: data as T }),
    } as ApiResponse<T>;
  }

  private resolveMessage(
    data: unknown,
    statusCode: number,
    customMessage?: string,
  ): string {
    if (this.isMessageOnly(data)) {
      return data.message;
    }
    return (
      customMessage ?? STATUS_MESSAGE_MAP[statusCode] ?? GENERAL_SUCCESS.OK
    );
  }

  private isAlreadyFormatted(data: unknown): data is ApiResponse<T> {
    return data !== null && typeof data === 'object' && 'success' in data;
  }

  private isMessageOnly(data: unknown): data is { message: string } {
    if (data === null || typeof data !== 'object') return false;
    const keys = Object.keys(data);
    return keys.length === 1 && 'message' in data;
  }
}
