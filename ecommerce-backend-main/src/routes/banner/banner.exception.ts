import { createErrorFactory } from 'src/shared/foundation';

import { BANNER_ERROR_REGISTRY } from './banner.constants';

const create = createErrorFactory(BANNER_ERROR_REGISTRY);

export const BannerErrors = {
  NotFound: () => create('NOT_FOUND'),
} as const;
