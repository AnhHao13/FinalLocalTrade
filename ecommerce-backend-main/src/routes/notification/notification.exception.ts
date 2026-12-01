import { createErrorFactory } from 'src/shared/foundation';

import { NOTIFICATION_ERROR_REGISTRY } from './notification.constants';

const create = createErrorFactory(NOTIFICATION_ERROR_REGISTRY);

export const NotificationErrors = {
  NotFound: () => create('NOT_FOUND'),
} as const;
