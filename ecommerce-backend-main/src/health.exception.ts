import { createErrorFactory } from 'src/shared/foundation';
import { OBSERVABILITY_ERROR_REGISTRY } from 'src/shared/foundation';

const create = createErrorFactory(OBSERVABILITY_ERROR_REGISTRY);

export const HealthErrors = {
  ServiceNotReady: () => create('SERVICE_NOT_READY'),
} as const;
