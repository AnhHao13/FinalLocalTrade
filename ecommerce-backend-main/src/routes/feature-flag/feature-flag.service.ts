import { Injectable } from '@nestjs/common';
import { FeatureFlagRepository } from './feature-flag.repo';
import { FeatureFlagErrors } from './feature-flag.exception';

export const FEATURE_FLAG_KEYS = {
  PAYMENT_MOMO: 'PAYMENT_MOMO',
  PAYMENT_VNPAY: 'PAYMENT_VNPAY',
  PAYMENT_SEPAY: 'PAYMENT_SEPAY',
  BLOG: 'BLOG',
  COUPON: 'COUPON',
  REVIEWS: 'REVIEWS',
  HR_ATTENDANCE: 'HR_ATTENDANCE',
  AI_RECOMMENDATIONS: 'AI_RECOMMENDATIONS',
  AI_CHAT: 'AI_CHAT',
  QR_CODE: 'QR_CODE',
  SELLER_PAYOUTS: 'SELLER_PAYOUTS',
} as const;

export type FeatureFlagKey =
  (typeof FEATURE_FLAG_KEYS)[keyof typeof FEATURE_FLAG_KEYS];

const FEATURE_FLAG_KEY_SET = new Set<FeatureFlagKey>(
  Object.values(FEATURE_FLAG_KEYS),
);

const isFeatureFlagKey = (key: string): key is FeatureFlagKey =>
  FEATURE_FLAG_KEY_SET.has(key as FeatureFlagKey);

@Injectable()
export class FeatureFlagService {
  constructor(private readonly featureFlagRepo: FeatureFlagRepository) {}

  async getAll() {
    const flags = await this.featureFlagRepo.getAll();
    return flags.reduce<Record<string, boolean>>((acc, flag) => {
      acc[flag.key] = flag.isEnabled;
      return acc;
    }, {});
  }

  async isEnabled(key: string): Promise<boolean> {
    const flag = await this.featureFlagRepo.findByKey(key);
    return flag?.isEnabled ?? false; // Fail-safe default for unknown flags
  }

  async update(key: string, isEnabled: boolean) {
    if (!isFeatureFlagKey(key)) {
      throw FeatureFlagErrors.InvalidKey();
    }
    return await this.featureFlagRepo.upsert(key, isEnabled);
  }

  async seedDefaults() {
    const defaults = Object.values(FEATURE_FLAG_KEYS).map((key) => ({
      key,
      isEnabled: true,
      description: `Feature flag for ${key}`,
    }));

    for (const flag of defaults) {
      await this.featureFlagRepo.seedUpsert(
        flag.key,
        flag.isEnabled,
        flag.description,
      );
    }
  }
}
