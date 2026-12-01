import { createErrorFactory } from 'src/shared/foundation';
import { POS_ERROR_REGISTRY } from './pos.error';

const create = createErrorFactory(POS_ERROR_REGISTRY);

export const PosErrors = {
  TabNotFound: () => create('POS_TAB_NOT_FOUND', { field: 'tabId' }),
  TabAlreadyClosed: () => create('POS_TAB_ALREADY_CLOSED'),
  TabAlreadyCheckedOut: () => create('POS_TAB_ALREADY_CHECKED_OUT'),
  TabEmpty: () => create('POS_TAB_EMPTY'),
  CustomerRequired: () => create('POS_TAB_CUSTOMER_REQUIRED'),
  CustomerNotFound: () => create('CUSTOMER_NOT_FOUND', { field: 'customerId' }),
  ShopNotFound: () => create('SHOP_NOT_FOUND', { field: 'shopId' }),
  SkuNotFound: () => create('SKU_NOT_FOUND', { field: 'skuId' }),
  SkuNotBelongToShop: () =>
    create('SKU_NOT_BELONG_TO_SHOP', { field: 'skuId' }),
  StockExceeded: () => create('STOCK_EXCEEDED', { field: 'quantity' }),
  OrderAlreadyProcessing: () => create('ORDER_ALREADY_PROCESSING'),
} as const;
