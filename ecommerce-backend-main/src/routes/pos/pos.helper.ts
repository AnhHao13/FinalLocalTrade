import { randomUUID } from 'crypto';

import { POS_DEFAULTS } from './pos.constant';

const CODE_LENGTH = 12;

export const buildPosTabCode = (length = CODE_LENGTH) =>
  `${POS_DEFAULTS.POS_TAB_CODE_PREFIX}-${randomUUID().replace(/-/g, '').slice(0, length).toUpperCase()}`;

export const buildScopedIdempotencyKey = (
  idempotencyKey: string,
  scope: string | number,
) => `${idempotencyKey}:${scope}`;
