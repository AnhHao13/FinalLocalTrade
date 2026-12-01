// src/shared/platform/services/distributed-lock.service.ts

import { Injectable, Logger } from '@nestjs/common';
import { RedisService } from './redis.service';
import { randomBytes } from 'crypto';

/** Options for acquiring a distributed lock */
export interface LockOptions {
  /** Lock time-to-live in seconds (auto-release safety net) */
  ttlSeconds?: number;
  /** Maximum time to wait for lock acquisition in milliseconds */
  waitTimeoutMs?: number;
  /** Interval between retry attempts in milliseconds */
  retryIntervalMs?: number;
}

/** Result of a lock acquisition attempt */
export interface LockHandle {
  /** Whether the lock was acquired */
  acquired: boolean;
  /** Opaque token for releasing the lock (only the acquirer can release) */
  token: string;
  /** The lock key */
  key: string;
}

/**
 * Redis-backed distributed lock service (Redlock-lite single-instance).
 *
 * Prevents concurrent execution of critical sections across multiple
 * server instances. Essential for:
 * - Inventory reservation (prevent overselling)
 * - Payment processing (prevent double-charge)
 * - Scheduled job deduplication
 *
 * Uses SET NX with unique token for safe owner-only release.
 *
 * @example
 * ```typescript
 * // Simple lock/unlock
 * const lock = await this.lockService.acquire(`order:${orderId}`);
 * if (!lock.acquired) throw new ConflictException('Order is being processed');
 *
 * try {
 *   await this.processOrder(orderId);
 * } finally {
 *   await this.lockService.release(lock);
 * }
 *
 * // Using the withLock helper
 * const result = await this.lockService.withLock(
 *   `inventory:${skuId}`,
 *   async () => this.reserveStock(skuId, quantity),
 *   { ttlSeconds: 10 },
 * );
 * ```
 */
@Injectable()
export class DistributedLockService {
  private readonly logger = new Logger(DistributedLockService.name);
  private static readonly PREFIX = 'lock:';
  private static readonly DEFAULT_TTL = 30; // seconds
  private static readonly DEFAULT_WAIT_TIMEOUT = 5000; // ms
  private static readonly DEFAULT_RETRY_INTERVAL = 100; // ms

  constructor(private readonly redis: RedisService) {}

  /**
   * Attempt to acquire a distributed lock.
   *
   * @param key - Resource identifier to lock
   * @param options - Lock configuration
   * @returns Lock handle with acquisition status and release token
   */
  async acquire(key: string, options?: LockOptions): Promise<LockHandle> {
    const fullKey = DistributedLockService.PREFIX + key;
    const token = randomBytes(16).toString('hex');
    const ttl = options?.ttlSeconds ?? DistributedLockService.DEFAULT_TTL;
    const waitTimeout =
      options?.waitTimeoutMs ?? DistributedLockService.DEFAULT_WAIT_TIMEOUT;
    const retryInterval =
      options?.retryIntervalMs ?? DistributedLockService.DEFAULT_RETRY_INTERVAL;

    const deadline = Date.now() + waitTimeout;

    while (Date.now() < deadline) {
      const acquired = await this.redis.setNx(fullKey, token, ttl);

      if (acquired) {
        this.logger.debug(`Lock ACQUIRED: ${key}`);
        return { acquired: true, token, key: fullKey };
      }

      // Wait before retrying
      await this.delay(retryInterval);
    }

    this.logger.debug(`Lock TIMEOUT: ${key}`);
    return { acquired: false, token, key: fullKey };
  }

  /**
   * Release a lock. Only succeeds if the caller holds the lock (token match).
   *
   * @param handle - Lock handle returned by {@link acquire}
   * @returns Whether the lock was successfully released
   */
  async release(handle: LockHandle): Promise<boolean> {
    if (!handle.acquired) return false;

    // Verify ownership before deleting (compare token)
    const currentValue = await this.redis.get(handle.key);

    if (currentValue === handle.token) {
      const deleted = await this.redis.delete(handle.key);
      if (deleted) {
        this.logger.debug(
          `Lock RELEASED: ${handle.key.replace(DistributedLockService.PREFIX, '')}`,
        );
      }
      return deleted;
    }

    // Lock was taken by another process (expired and re-acquired)
    this.logger.warn(
      `Lock STOLEN: ${handle.key.replace(DistributedLockService.PREFIX, '')}`,
    );
    return false;
  }

  /**
   * Execute a function while holding a distributed lock.
   * Automatically acquires and releases the lock.
   *
   * @param key - Resource identifier to lock
   * @param fn - Function to execute within the lock
   * @param options - Lock configuration
   * @returns The function's return value, or `null` if the lock couldn't be acquired
   */
  async withLock<T>(
    key: string,
    fn: () => Promise<T>,
    options?: LockOptions,
  ): Promise<T | null> {
    const lock = await this.acquire(key, options);

    if (!lock.acquired) {
      this.logger.warn(`withLock FAILED to acquire: ${key}`);
      return null;
    }

    try {
      return await fn();
    } finally {
      await this.release(lock);
    }
  }

  /** Extend the TTL of an existing lock */
  async extend(
    handle: LockHandle,
    additionalSeconds: number,
  ): Promise<boolean> {
    if (!handle.acquired) return false;

    const currentValue = await this.redis.get(handle.key);
    if (currentValue !== handle.token) return false;

    return this.redis.setWithExpiry(
      handle.key,
      handle.token,
      additionalSeconds,
    );
  }

  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}
