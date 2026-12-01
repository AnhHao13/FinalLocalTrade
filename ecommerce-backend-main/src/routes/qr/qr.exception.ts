import { createErrorFactory } from 'src/shared/foundation';

import { QR_ERROR_REGISTRY } from './qr.constants';

const create = createErrorFactory(QR_ERROR_REGISTRY);

export const QRErrors = {
  NotFound: () => create('NOT_FOUND'),
} as const;
