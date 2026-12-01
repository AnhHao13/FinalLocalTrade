import { Throttle } from '@nestjs/throttler';
import type { RateLimitConfig } from '../../foundation/types/rate-limit.type';

/**
 * Apply rate limiting to a controller method or class.
 *
 * @example
 * ```ts
 * @RateLimit(RateLimitPresets.STRICT)
 * @Post('login')
 * login() { ... }
 * ```
 */
export const RateLimit = (config: RateLimitConfig) =>
  Throttle({
    default: {
      limit: config.limit,
      ttl: config.windowSeconds * 1000,
      blockDuration: config.windowSeconds * 1000,
    },
  });
