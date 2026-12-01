export const CART_SUCCESS = {
  ITEM_ADDED: 'Cart.ItemAdded',
  ITEM_UPDATED: 'Cart.ItemUpdated',
  ITEM_REMOVED: 'Cart.ItemRemoved',
} as const;

export type CartSuccessKey = keyof typeof CART_SUCCESS;
