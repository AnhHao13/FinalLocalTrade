import { HttpStatus } from '@nestjs/common';

import { ErrorMetadata } from 'src/shared/foundation';

export const QR_ERROR_REGISTRY = {
  NOT_FOUND: {
    errorCode: 'QR_NOT_FOUND',
    messageKey: 'QR.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'QR code not found or expired',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type QRErrorKey = keyof typeof QR_ERROR_REGISTRY;
