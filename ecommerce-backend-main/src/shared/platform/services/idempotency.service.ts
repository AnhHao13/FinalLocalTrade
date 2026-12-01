// src/shared/platform/services/idempotency.service.ts

import { Injectable, Logger } from '@nestjs/common';
import { toRedisStorableValue } from '../../foundation/helpers';
import { RedisService } from './redis.service';

/** Result of an idempotency check */
export interface IdempotencyResult<T = unknown> {
  /** Whether this key was already processed */
  isDuplicate: boolean;
  /** Cached result from previous execution (if duplicate) */
  cachedResult?: T;
}

/**
 * Redis-backed idempotency service for exactly-once semantics.
 *
 * Prevents accidental double-execution of critical operations
 * (payment processing, order creation) caused by client retries,
 * network timeouts, or webhook re-delivery.
 *
 * **Pattern**: Acquire → Execute → Save (or Release on failure).
 *
 * @example
 * ```typescript
 * // 1. Check idempotency
 * const idem = await this.idempotencyService.check<OrderType>(
 *   `order:create:${idempotencyKey}`,
 *   3600,
 * );
 * if (idem.isDuplicate) return idem.cachedResult;
 *
 * // 2. Execute operation
 * const order = await this.createOrder(data);
 *
 * // 3. Save result for future duplicate requests
 * await this.idempotencyService.save(key, order, 3600);
 * return order;
 * ```
 */
@Injectable()
export class IdempotencyService {
  private readonly logger = new Logger(IdempotencyService.name);
  private static readonly PREFIX = 'idempotency:';

  constructor(private readonly redis: RedisService) {}

  /**
   * Check if an idempotency key has already been processed.
   *
   * @param key - Unique operation key (e.g., `order:create:{clientKey}`)
   * @param ttlSeconds - How long to keep the idempotency record
   * @returns Whether this is a duplicate and the cached result if available
   */
  async check<T = unknown>(
    key: string,
    ttlSeconds: number,
  ): Promise<IdempotencyResult<T>> {
    const fullKey = IdempotencyService.PREFIX + key;

    // Attempt atomic SET NX (only succeeds if key doesn't exist)
    const acquired = await this.redis.setNx(fullKey, 'processing', ttlSeconds);

    if (acquired) {
      return { isDuplicate: false };
    }

    // Key exists — try to retrieve cached result
    const cached = await this.redis.getJson<T>(fullKey);
    if (
      cached !== null &&
      cached !== undefined &&
      !(typeof cached === 'string' && cached === 'processing')
    ) {
      this.logger.debug(`Idempotency HIT: ${key}`);
      return { isDuplicate: true, cachedResult: cached };
    }

    // Key exists but still processing (concurrent request)
    this.logger.debug(`Idempotency IN-PROGRESS: ${key}`);
    return { isDuplicate: true };
  }

  /**
   * Save the result of a successfully completed idempotent operation.
   *
   * @param key - Same key passed to {@link check}
   * @param result - Operation result to cache
   * @param ttlSeconds - TTL for the cached result
   */
  async save<T>(key: string, result: T, ttlSeconds: number): Promise<void> {
    const fullKey = IdempotencyService.PREFIX + key;
    await this.redis.setWithExpiry(
      fullKey,
      toRedisStorableValue(result),
      ttlSeconds,
    );
  }

  /**
   * Remove an idempotency key.
   * Call this if the operation failed and should be retried.
   */
  async release(key: string): Promise<boolean> {
    return this.redis.delete(IdempotencyService.PREFIX + key);
  }
}
