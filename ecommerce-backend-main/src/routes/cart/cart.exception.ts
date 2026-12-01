import { createErrorFactory } from 'src/shared/foundation';
import { CART_ERROR_REGISTRY } from './cart.error';

const create = createErrorFactory(CART_ERROR_REGISTRY);

export const CartErrors = {
  ItemNotFound: () => create('CART_ITEM_NOT_FOUND', { field: 'cartItemId' }),
  SkuNotFound: () => create('SKU_NOT_FOUND', { field: 'skuId' }),
  StockExceeded: () => create('STOCK_EXCEEDED', { field: 'quantity' }),
} as const;
