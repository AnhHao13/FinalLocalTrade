import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { createClient, RedisClientType } from 'redis';
import { envConfig } from '../config';

@Injectable()
export class RedisService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private client: RedisClientType;
  private isConnected = false;

  constructor() {
    this.client = createClient({
      url: envConfig.REDIS_URL,
      socket: {
        connectTimeout: 10_000,
        reconnectStrategy: (retries) => {
          if (retries > 10) {
            this.logger.error(
              'Redis: Max reconnection attempts reached. Giving up.',
            );
            return new Error('Max reconnection attempts reached');
          }
          const delay = Math.min(retries * 100, 3000);
          this.logger.warn(`Redis: Reconnecting in ${delay}ms...`);
          return delay;
        },
      },
    });

    this.client.on('error', (err) => {
      this.logger.error('Redis Client Error', err);
      this.isConnected = false;
    });

    this.client.on('connect', () => {
      this.logger.log('Redis: Connection established');
      this.isConnected = true;
    });

    this.client.on('ready', () => {
      this.logger.log('Redis: Client ready');
    });
  }

  async onModuleInit(): Promise<void> {
    try {
      this.logger.log('Redis: Attempting connection...');
      await this.client.connect();
      this.logger.log('Redis: Successfully connected');
    } catch (error) {
      this.logger.error('Redis: Failed to connect', error);
      // Don't throw - allow graceful degradation
    }
  }

  async onModuleDestroy(): Promise<void> {
    try {
      if (this.isConnected) {
        await this.client.quit();
        this.logger.log('Redis: Disconnected gracefully');
      }
    } catch (error) {
      this.logger.error('Redis: Error during disconnection', error);
    }
  }

  /**
   * Check if Redis is available for operations
   */
  isAvailable(): boolean {
    return this.isConnected;
  }

  /**
   * Set a value with automatic expiration (TTL)
   *
   * @param key - Redis key
   * @param value - Value to store (will be stringified)
   * @param ttlSeconds - Time-to-live in seconds
   */
  async setWithExpiry(
    key: string,
    value: string | number | boolean | object,
    ttlSeconds: number,
  ): Promise<boolean> {
    if (!this.isConnected) {
      this.logger.warn('Redis: Skipping SET - not connected');
      return false;
    }

    try {
      const stringValue =
        typeof value === 'object' ? JSON.stringify(value) : String(value);
      await this.client.setEx(key, ttlSeconds, stringValue);
      return true;
    } catch (error) {
      this.logger.error(`Redis: SET failed for key ${key}`, error);
      return false;
    }
  }

  /**
   * Get a value from Redis
   *
   * @param key - Redis key
   * @returns Stored value or null if not found/error
   */
  async get(key: string): Promise<string | null> {
    if (!this.isConnected) {
      return null;
    }

    try {
      return await this.client.get(key);
    } catch (error) {
      this.logger.error(`Redis: GET failed for key ${key}`, error);
      return null;
    }
  }

  /**
   * Get and parse JSON value from Redis
   *
   * @param key - Redis key
   * @returns Parsed object or null
   */
  async getJson<T>(key: string): Promise<T | null> {
    const value = await this.get(key);
    if (!value) return null;

    try {
      return JSON.parse(value) as T;
    } catch {
      this.logger.warn(`Redis: Failed to parse JSON for key ${key}`);
      return null;
    }
  }

  /**
   * Delete a key from Redis
   *
   * @param key - Redis key to delete
   */
  async delete(key: string): Promise<boolean> {
    if (!this.isConnected) {
      return false;
    }

    try {
      await this.client.del(key);
      return true;
    } catch (error) {
      this.logger.error(`Redis: DEL failed for key ${key}`, error);
      return false;
    }
  }

  /**
   * Increment a counter with automatic expiration
   * Useful for rate limiting
   *
   * @param key - Redis key
   * @param ttlSeconds - TTL for the key (set only on first increment)
   * @returns Current count after increment, or -1 on error
   */
  async incrementWithExpiry(key: string, ttlSeconds: number): Promise<number> {
    if (!this.isConnected) {
      return -1;
    }

    try {
      const multi = this.client.multi();
      multi.incr(key);
      multi.expire(key, ttlSeconds, 'NX'); // Set TTL only if not exists

      const results = await multi.exec();
      return typeof results?.[0] === 'number' ? results[0] : -1;
    } catch (error) {
      this.logger.error(`Redis: INCR failed for key ${key}`, error);
      return -1;
    }
  }

  /**
   * Get the current value of a counter
   *
   * @param key - Redis key
   * @returns Current count or 0 if not found
   */
  async getCounter(key: string): Promise<number> {
    const value = await this.get(key);
    return value ? parseInt(value, 10) : 0;
  }

  /**
   * Add to a set with automatic expiration
   * Useful for tracking unique values (e.g., active sessions)
   *
   * @param key - Redis set key
   * @param member - Member to add
   * @param ttlSeconds - TTL for the set
   */
  async addToSet(
    key: string,
    member: string,
    ttlSeconds?: number,
  ): Promise<boolean> {
    if (!this.isConnected) {
      return false;
    }

    try {
      await this.client.sAdd(key, member);
      if (ttlSeconds) {
        await this.client.expire(key, ttlSeconds, 'NX');
      }
      return true;
    } catch (error) {
      this.logger.error(`Redis: SADD failed for key ${key}`, error);
      return false;
    }
  }

  /**
   * Check if member exists in a set
   *
   * @param key - Redis set key
   * @param member - Member to check
   */
  async isInSet(key: string, member: string): Promise<boolean> {
    if (!this.isConnected) {
      return false;
    }

    try {
      const result = await this.client.sIsMember(key, member);
      // Redis returns boolean in node-redis v4+
      return Boolean(result);
    } catch (error) {
      this.logger.error(`Redis: SISMEMBER failed for key ${key}`, error);
      return false;
    }
  }

  /**
   * Remove a member from a set
   *
   * @param key - Redis set key
   * @param member - Member to remove
   */
  async removeFromSet(key: string, member: string): Promise<boolean> {
    if (!this.isConnected) {
      return false;
    }

    try {
      await this.client.sRem(key, member);
      return true;
    } catch (error) {
      this.logger.error(`Redis: SREM failed for key ${key}`, error);
      return false;
    }
  }

  /**
   * Set a key only if it does not already exist (SET NX).
   * Atomically sets the key with a TTL — used for idempotency and distributed locks.
   *
   * @param key - Redis key
   * @param value - Value to store
   * @param ttlSeconds - Time-to-live in seconds
   * @returns `true` if the key was set (did not exist), `false` if it already existed
   */
  async setNx(
    key: string,
    value: string | number | object,
    ttlSeconds: number,
  ): Promise<boolean> {
    if (!this.isConnected) {
      this.logger.warn('Redis: Skipping SET NX - not connected');
      return false;
    }

    try {
      const stringValue =
        typeof value === 'object' ? JSON.stringify(value) : String(value);
      const result = await this.client.set(key, stringValue, {
        NX: true,
        EX: ttlSeconds,
      });
      return result === 'OK';
    } catch (error) {
      this.logger.error(`Redis: SET NX failed for key ${key}`, error);
      return false;
    }
  }

  /**
   * SCAN for keys matching a pattern.
   * Uses cursor-based iteration — safe for production (never blocks).
   */
  async scanKeys(pattern: string, count = 100): Promise<string[]> {
    if (!this.isConnected) return [];

    try {
      const keys: string[] = [];

      for await (const batch of this.client.scanIterator({
        MATCH: pattern,
        COUNT: count,
      })) {
        if (Array.isArray(batch)) {
          keys.push(...batch);
        } else {
          keys.push(batch);
        }
      }

      return keys;
    } catch (error) {
      this.logger.error(`Redis: SCAN failed for pattern ${pattern}`, error);
      return [];
    }
  }
}
