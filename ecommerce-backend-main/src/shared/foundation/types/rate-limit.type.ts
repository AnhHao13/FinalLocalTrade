import type { Request } from 'express';

export interface RateLimitConfig {
  limit: number;
  windowSeconds: number;
  keyGenerator?: (req: Request) => string;
  skipIf?: (req: Request) => boolean;
  errorMessage?: string;
}
