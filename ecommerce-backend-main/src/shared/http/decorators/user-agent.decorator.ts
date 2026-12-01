import { createParamDecorator, ExecutionContext } from '@nestjs/common';

export const UserAgent = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest();
    const rawUserAgent =
      request.headers['user-agent'] ??
      request.headers['User-Agent'] ??
      'unknown';

    return typeof rawUserAgent === 'string' ? rawUserAgent : 'unknown';
  },
);
