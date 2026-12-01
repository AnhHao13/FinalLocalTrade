import { Prisma } from '../../../../generated/prisma/client';

/**
 * Result type for transaction operations
 */
export type TransactionResult<T> =
  | { success: true; data: T }
  | { success: false; error: Error };

/**
 * Options for transaction execution
 */
export interface TransactionOptions {
  /** Maximum time to wait for transaction lock (ms) */
  maxWait?: number;
  /** Maximum transaction execution time (ms) */
  timeout?: number;
  /** Isolation level for the transaction */
  isolationLevel?:
    | 'ReadUncommitted'
    | 'ReadCommitted'
    | 'RepeatableRead'
    | 'Serializable';
}

/**
 * Prisma client type for use within transactions
 * Uses Prisma's built-in TransactionClient type for correct compatibility
 */
export type TransactionClient = Prisma.TransactionClient;

/**
 * Transaction function signature
 */
export type TransactionFn<T> = (prisma: TransactionClient) => Promise<T>;
