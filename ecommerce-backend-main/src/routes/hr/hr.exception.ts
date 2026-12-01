import { createErrorFactory } from 'src/shared/foundation';

import { HR_ERROR_REGISTRY } from './hr.constants';

const create = createErrorFactory(HR_ERROR_REGISTRY);

export const HRErrors = {
  AlreadyClockedIn: () => create('ALREADY_CLOCKED_IN'),
  NotClockedIn: () => create('NOT_CLOCKED_IN'),
} as const;
