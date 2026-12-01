import { HttpStatus } from '@nestjs/common';

import { ErrorMetadata } from 'src/shared/foundation';

export const NOTIFICATION_SUCCESS = {
  READ: 'Notification.Read',
  ALL_READ: 'Notification.AllRead',
  DELETED: 'Notification.Deleted',
} as const;

export type NotificationSuccessKey = keyof typeof NOTIFICATION_SUCCESS;

export const NOTIFICATION_ERROR_REGISTRY = {
  NOT_FOUND: {
    errorCode: 'NOTIFICATION_NOT_FOUND',
    messageKey: 'Notification.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Notification not found',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type NotificationErrorKey = keyof typeof NOTIFICATION_ERROR_REGISTRY;
