export const RATE_LIMIT_KEY = 'rate_limit';

export const RateLimitPresets = {
  STRICT: { limit: 5, windowSeconds: 60 },
  STANDARD: { limit: 30, windowSeconds: 60 },
  RELAXED: { limit: 100, windowSeconds: 60 },
  OTP: { limit: 3, windowSeconds: 300 },
  BURST: { limit: 10, windowSeconds: 10 },
} as const;

export type RateLimitPreset = keyof typeof RateLimitPresets;
