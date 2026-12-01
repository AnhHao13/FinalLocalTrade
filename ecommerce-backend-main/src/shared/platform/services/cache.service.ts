import { Injectable, Logger } from '@nestjs/common';
import { toRedisStorableValue } from '../../foundation/helpers';
import { RedisService } from './redis.service';

/**
 * Cache-Aside pattern wrapper over RedisService.
 *
 * Provides typed `getOrSet` with automatic TTL management
 * and key-based / pattern-based invalidation.
 */
@Injectable()
export class CacheService {
  private readonly logger = new Logger(CacheService.name);

  /** Default TTL in seconds (5 minutes) */
  private static readonly DEFAULT_TTL = 300;

  constructor(private readonly redis: RedisService) {}

  /**
   * Cache-Aside: return cached value or execute `factory`, cache the result, and return it.
   *
   * Falls through gracefully when Redis is unavailable — always calls `factory` in that case.
   */
  async getOrSet<T>(
    key: string,
    factory: () => Promise<T>,
    ttlSeconds: number = CacheService.DEFAULT_TTL,
  ): Promise<T> {
    // Try cache first
    const cached = await this.redis.getJson<T>(key);
    if (cached !== null) {
      this.logger.debug(`Cache HIT: ${key}`);
      return cached;
    }

    // Cache miss — fetch from source
    this.logger.debug(`Cache MISS: ${key}`);
    const data = await factory();

    // Store in cache (fire-and-forget, don't block response)
    void this.redis.setWithExpiry(key, toRedisStorableValue(data), ttlSeconds);

    return data;
  }

  /** Invalidate a single cache key */
  async invalidate(key: string): Promise<boolean> {
    this.logger.debug(`Cache INVALIDATE: ${key}`);
    return this.redis.delete(key);
  }

  /**
   * Invalidate all keys matching a prefix.
   * Uses Redis SCAN to avoid blocking — safe for production.
   */
  async invalidateByPrefix(prefix: string): Promise<number> {
    if (!this.redis.isAvailable()) return 0;

    this.logger.debug(`Cache INVALIDATE prefix: ${prefix}*`);
    const keys = await this.redis.scanKeys(`${prefix}*`);
    if (!keys.length) return 0;

    await Promise.all(keys.map((k) => this.redis.delete(k)));
    return keys.length;
  }

  /** Direct cache set (for manual cache warming) */
  async set<T>(
    key: string,
    data: T,
    ttlSeconds: number = CacheService.DEFAULT_TTL,
  ): Promise<boolean> {
    return this.redis.setWithExpiry(
      key,
      toRedisStorableValue(data),
      ttlSeconds,
    );
  }

  /** Direct cache get */
  async get<T>(key: string): Promise<T | null> {
    return this.redis.getJson<T>(key);
  }
}
