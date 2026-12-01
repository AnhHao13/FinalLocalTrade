/**
 * Retryable error configuration
 */
export const RETRYABLE_ERROR_CONFIG = {
  /** Prisma error codes that are safe to retry */
  prismaCodes: [
    'P2024', // Timed out fetching a new connection from the pool
    'P2028', // Transaction API error (can be transient)
    'P2034', // Transaction failed due to a write conflict or deadlock
  ],
  /** PostgreSQL error codes that are safe to retry */
  postgresCodes: [
    '40001', // Serialization failure
    '40P01', // Deadlock detected
    '08000', // Connection exception
    '08003', // Connection does not exist
    '08006', // Connection failure
    '57P01', // Admin shutdown
    '57P02', // Crash shutdown
    '57P03', // Cannot connect now
  ],
  /** Error message patterns indicating transient issues */
  messagePatterns: [
    'connection',
    'timeout',
    'etimedout',
    'econnreset',
    'econnrefused',
    'epipe',
    'socket hang up',
    'connect enoent',
  ],
} as const;

/** Default transaction configuration */
export const DEFAULT_TX_OPTIONS = {
  maxWait: 5000,
  timeout: 10000,
  isolationLevel: 'ReadCommitted' as const,
};

/** Default retry configuration */
export const DEFAULT_RETRY_OPTIONS = {
  maxRetries: 3,
  retryDelay: 100,
};
