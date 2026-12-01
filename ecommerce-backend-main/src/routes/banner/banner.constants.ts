import { HttpStatus } from '@nestjs/common';

import { ErrorMetadata } from 'src/shared/foundation';

export const BANNER_SUCCESS = {
  CREATED: 'Banner.Created',
  UPDATED: 'Banner.Updated',
  DELETED: 'Banner.Deleted',
} as const;

export type BannerSuccessKey = keyof typeof BANNER_SUCCESS;

export const BANNER_ERROR_REGISTRY = {
  NOT_FOUND: {
    errorCode: 'BANNER_NOT_FOUND',
    messageKey: 'Banner.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Banner not found',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type BannerErrorKey = keyof typeof BANNER_ERROR_REGISTRY;
