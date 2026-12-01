import { createErrorFactory } from 'src/shared/foundation';

import { FEATURE_FLAG_ERROR_REGISTRY } from './feature-flag.constants';

const create = createErrorFactory(FEATURE_FLAG_ERROR_REGISTRY);

export const FeatureFlagErrors = {
  NotFound: () => create('NOT_FOUND'),
  InvalidKey: () => create('INVALID_KEY'),
} as const;
