import {
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { ThrottlerGuard, ThrottlerLimitDetail } from '@nestjs/throttler';

@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType<'http' | 'ws' | 'rpc'>() !== 'http') {
      return true;
    }

    return super.canActivate(context);
  }

  protected getTracker(req: {
    ip?: string;
    user?: { userId?: number };
    headers?: Record<string, string | string[] | undefined>;
    socket?: { remoteAddress?: string };
  }): Promise<string> {
    if (req.user?.userId) {
      return Promise.resolve(`user:${req.user.userId}`);
    }

    const forwardedFor = req.headers?.['x-forwarded-for'];
    if (forwardedFor) {
      const rawValue = Array.isArray(forwardedFor)
        ? forwardedFor[0]
        : forwardedFor.split(',')[0];

      return Promise.resolve(`ip:${rawValue.trim()}`);
    }

    const realIp = req.headers?.['x-real-ip'];
    if (realIp) {
      return Promise.resolve(`ip:${Array.isArray(realIp) ? realIp[0] : realIp}`);
    }

    return Promise.resolve(
      `ip:${req.ip ?? req.socket?.remoteAddress ?? 'unknown'}`,
    );
  }

  protected throwThrottlingException(
    _context: ExecutionContext,
    throttlerLimitDetail: ThrottlerLimitDetail,
  ): Promise<void> {
    return Promise.reject(
      new HttpException(
        {
          success: false,
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          errorCode: 'RATE_LIMIT_EXCEEDED',
          message: 'Validation.RateLimitExceeded',
          retryAfter: throttlerLimitDetail.timeToBlockExpire,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      ),
    );
  }
}
