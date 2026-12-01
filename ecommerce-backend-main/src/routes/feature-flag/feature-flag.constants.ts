import { HttpStatus } from '@nestjs/common';

import { ErrorMetadata } from 'src/shared/foundation';

export const FEATURE_FLAG_ERROR_REGISTRY = {
  NOT_FOUND: {
    errorCode: 'FEATURE_FLAG_NOT_FOUND',
    messageKey: 'FeatureFlag.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Feature flag not found',
  },
  INVALID_KEY: {
    errorCode: 'FEATURE_FLAG_INVALID_KEY',
    messageKey: 'FeatureFlag.InvalidKey',
    status: HttpStatus.BAD_REQUEST,
    description: 'Invalid feature flag key',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type FeatureFlagErrorKey = keyof typeof FEATURE_FLAG_ERROR_REGISTRY;
