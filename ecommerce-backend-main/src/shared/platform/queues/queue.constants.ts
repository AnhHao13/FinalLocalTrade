/** Queue names used across the application */
export const QUEUE_NAMES = {
  EMAIL: 'email',
} as const;

/** Job names within each queue */
export const JOB_NAMES = {
  EMAIL: {
    SEND_OTP: 'send-otp',
  },
} as const;

/** Default job options */
export const JOB_DEFAULTS = {
  attempts: 3,
  backoff: {
    type: 'exponential' as const,
    delay: 2000,
  },
  removeOnComplete: { count: 100 },
  removeOnFail: { count: 500 },
} as const;
