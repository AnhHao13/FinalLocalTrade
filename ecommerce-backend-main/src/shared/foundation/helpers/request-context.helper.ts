import { randomUUID } from 'node:crypto';
import { Request } from 'express';
const normalizeHeaderValue = (value?: string | string[]): string | undefined => {
  const token = Array.isArray(value) ? value[0] : value;
  return token?.trim();
};

export const resolveTraceId = (request: Pick<Request, 'headers'>): string => {
  const correlationId = request.headers['x-correlation-id'];
  const requestId = request.headers['x-request-id'];
  const existingTraceId = normalizeHeaderValue(correlationId ?? requestId);

  return existingTraceId || randomUUID();
};

export const buildHttpRouteLabel = (
  request: Pick<Request, 'baseUrl' | 'route' | 'path'>,
): string => {
  const routePath =
    typeof request.route?.path === 'string' ? request.route.path : request.path;
  const baseUrl = request.baseUrl || '';

  if (!routePath) {
    return baseUrl || '/';
  }

  return `${baseUrl}${routePath}` || routePath;
};
