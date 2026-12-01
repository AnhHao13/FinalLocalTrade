export const POS_DEFAULTS = {
  ORDER_IDEMPOTENCY_TTL_SECONDS: 3600,
  COUNTRY_CODE: 'VN',
  POS_TAB_CODE_PREFIX: 'TAB',
} as const;

export const POS_SUCCESS = {
  TAB_CREATED: 'Pos.TabCreated',
  ITEM_UPSERTED: 'Pos.ItemUpserted',
  ITEM_REMOVED: 'Pos.ItemRemoved',
  CHECKED_OUT: 'Pos.CheckedOut',
} as const;

export type PosSuccessKey = keyof typeof POS_SUCCESS;
