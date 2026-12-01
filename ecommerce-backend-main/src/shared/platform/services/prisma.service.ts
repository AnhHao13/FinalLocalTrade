import {
  Injectable,
  Logger,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { PrismaClient } from '../../../../generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import {
  TransactionFn,
  TransactionOptions,
  TransactionResult,
} from '../../foundation/types/transaction.type';
import {
  DEFAULT_RETRY_OPTIONS,
  DEFAULT_TX_OPTIONS,
  RETRYABLE_ERROR_CONFIG,
} from '../../foundation/constants/prisma.constant';
import { envConfig } from '../config';

@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  private readonly logger = new Logger(PrismaService.name);

  /** Track connection state for health checks */
  private isConnected = false;

  constructor() {
    const adapter = new PrismaPg({
      connectionString: envConfig.DATABASE_URL,
    });

    super({
      adapter,
      log: [
        { emit: 'event', level: 'query' },
        { emit: 'event', level: 'info' },
        { emit: 'event', level: 'warn' },
        { emit: 'event', level: 'error' },
      ],
    });

    // Log slow queries in development
    if (envConfig.NODE_ENV !== 'production') {
      this.setupQueryLogging();
    }
  }

  /**
   * Initialize database connection on module startup
   */
  async onModuleInit(): Promise<void> {
    try {
      this.logger.log('Attempting database connection...');
      await this.$connect();
      this.isConnected = true;
      this.logger.log('Database connection established successfully');
    } catch (error) {
      this.isConnected = false;
      this.logger.error('Failed to connect to database', error);
      throw error; // Let NestJS handle shutdown
    }
  }

  /**
   * Gracefully disconnect on module shutdown
   */
  async onModuleDestroy(): Promise<void> {
    try {
      await this.$disconnect();
      this.isConnected = false;
      this.logger.log('Database disconnected gracefully');
    } catch (error) {
      this.logger.error('Error during database disconnection', error);
    }
  }

  /**
   * Check if database is connected (for health checks)
   */
  isDatabaseConnected(): boolean {
    return this.isConnected;
  }

  /**
   * Execute a function within a database transaction
   *
   * Automatically handles:
   * - Transaction begin/commit/rollback
   * - Error propagation with proper typing
   * - Timeout and isolation level configuration
   *
   * @param fn - Function to execute within transaction
   * @param options - Transaction configuration
   * @returns TransactionResult with success/failure status
   *
   * @example
   * ```typescript
   * const result = await prisma.executeTransaction(async (tx) => {
   *   await tx.user.update({ where: { id }, data: { balance: { decrement: 100 } } });
   *   await tx.transaction.create({ data: { userId: id, amount: -100 } });
   *   return { success: true };
   * });
   *
   * if (!result.success) {
   *   logger.error('Transaction failed', result.error);
   * }
   * ```
   */
  async executeTransaction<T>(
    fn: TransactionFn<T>,
    options: TransactionOptions = {},
  ): Promise<TransactionResult<T>> {
    const { maxWait, timeout, isolationLevel } = {
      ...DEFAULT_TX_OPTIONS,
      ...options,
    };

    try {
      const result = await this.$transaction(fn, {
        maxWait,
        timeout,
        isolationLevel,
      });

      return { success: true, data: result };
    } catch (error) {
      this.logger.error('Transaction failed', error);
      return {
        success: false,
        error: this.normalizeError(error),
      };
    }
  }

  /**
   * Execute a function within a transaction with automatic retry
   *
   * Useful for handling transient failures like deadlocks
   *
   * @param fn - Function to execute
   * @param options - Transaction and retry configuration
   * @returns TransactionResult with the operation result
   */
  async executeTransactionWithRetry<T>(
    fn: TransactionFn<T>,
    options: TransactionOptions & {
      maxRetries?: number;
      retryDelay?: number;
    } = {},
  ): Promise<TransactionResult<T>> {
    const {
      maxRetries = DEFAULT_RETRY_OPTIONS.maxRetries,
      retryDelay = DEFAULT_RETRY_OPTIONS.retryDelay,
      ...txOptions
    } = options;

    let lastError: Error | undefined;

    for (let attempt = 1; attempt <= maxRetries; attempt++) {
      const result = await this.executeTransaction(fn, txOptions);

      if (result.success) {
        return result;
      }

      lastError = result.error;

      if (!this.isRetryableError(result.error)) {
        return result;
      }

      this.logger.warn(
        `Transaction attempt ${attempt}/${maxRetries} failed, retrying in ${retryDelay * attempt}ms`,
        { error: result.error.message },
      );

      await this.delay(retryDelay * attempt);
    }

    return {
      success: false,
      error: lastError ?? new Error('Max retries exceeded'),
    };
  }

  /**
   * Setup query logging for development
   */
  private setupQueryLogging(): void {
    this.logger.debug('Query logging enabled for development');
  }

  private getErrorCode(error: Error): string {
    const code = Reflect.get(error, 'code');
    return typeof code === 'string' ? code : '';
  }

  /**
   * Check if an error is retryable (deadlock, connection issues, etc.)
   */
  private isRetryableError(error: Error): boolean {
    const errorCode = this.getErrorCode(error);
    const errorMessage = (error.message ?? '').toLowerCase();
    const { prismaCodes, postgresCodes, messagePatterns } =
      RETRYABLE_ERROR_CONFIG;

    // Check direct error code match
    if (
      (prismaCodes as readonly string[]).includes(errorCode) ||
      (postgresCodes as readonly string[]).includes(errorCode)
    ) {
      return true;
    }

    // Check if error codes appear in message
    const allCodes = [...prismaCodes, ...postgresCodes];
    if (allCodes.some((code) => errorMessage.includes(code.toLowerCase()))) {
      return true;
    }

    // Check message patterns
    return messagePatterns.some((pattern) => errorMessage.includes(pattern));
  }

  /**
   * Normalize unknown error to Error instance
   */
  private normalizeError(error: unknown): Error {
    return error instanceof Error ? error : new Error(String(error));
  }

  /**
   * Delay execution for specified milliseconds
   */
  private delay(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  /**
   * Generate a WHERE clause that excludes soft-deleted records
   * Helper for consistent soft-delete filtering
   *
   * @example
   * ```typescript
   * const users = await prisma.user.findMany({
   *   where: { ...prisma.notDeleted(), status: 'ACTIVE' }
   * });
   * ```
   */
  notDeleted(): { deletedAt: null } {
    return { deletedAt: null };
  }

  /**
   * Generate a WHERE clause for soft-deleted records only
   */
  onlyDeleted(): { deletedAt: { not: null } } {
    return { deletedAt: { not: null } };
  }
}
