import { HttpStatus } from '@nestjs/common';
import { ErrorMetadata } from '../../types/error-options.type';

export const OBSERVABILITY_ERROR_REGISTRY = {
  SERVICE_NOT_READY: {
    errorCode: 'OBSERVABILITY_SERVICE_NOT_READY',
    messageKey: 'Observability.ServiceNotReady',
    status: HttpStatus.SERVICE_UNAVAILABLE,
    description: 'Service is not ready to receive traffic.',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type ObservabilityErrorKey = keyof typeof OBSERVABILITY_ERROR_REGISTRY;
