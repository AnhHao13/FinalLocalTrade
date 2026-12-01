import { createErrorFactory } from 'src/shared/foundation';

import { AI_ERROR_REGISTRY } from './ai.constant';

const create = createErrorFactory(AI_ERROR_REGISTRY);

export const AIErrors = {
  ProviderNotConfigured: () => create('PROVIDER_NOT_CONFIGURED'),
} as const;
