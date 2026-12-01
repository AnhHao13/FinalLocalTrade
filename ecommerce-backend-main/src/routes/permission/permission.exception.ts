import { createErrorFactory } from 'src/shared/foundation';

import { PERMISSION_ERROR_REGISTRY } from './permission.constants';

const create = createErrorFactory(PERMISSION_ERROR_REGISTRY);

export const PermissionErrors = {
  NotFoundPermission: () => create('NotFoundPermission', { field: 'id' }),
  PermissionAlreadyExists: () =>
    create('PermissionAlreadyExists', { field: ['path', 'method'] }),
} as const;
