import { createErrorFactory } from 'src/shared/foundation';
import { ORDER_ERROR_REGISTRY } from './order.error';

const create = createErrorFactory(ORDER_ERROR_REGISTRY);

export const OrderErrors = {
  AlreadyProcessing: () => create('ORDER_ALREADY_PROCESSING'),
  CartItemsNotFound: () =>
    create('CART_ITEMS_NOT_FOUND', { field: 'cartItemIds' }),
  NotFound: () => create('ORDER_NOT_FOUND', { field: 'orderId' }),
  NotCancellable: () => create('ORDER_NOT_CANCELLABLE'),
  LinesRequired: () => create('ORDER_LINES_REQUIRED', { field: 'lines' }),
  ShippingReceiverRequired: () =>
    create('SHIPPING_RECEIVER_REQUIRED', { field: 'receiver' }),
  ShippingAddressNotFound: () =>
    create('SHIPPING_ADDRESS_NOT_FOUND', { field: 'shippingAddressId' }),
  PosTabAlreadyCheckedOut: () => create('POS_TAB_ALREADY_CHECKED_OUT'),
  PosMultiShopNotSupported: () => create('POS_TAB_MULTI_SHOP_NOT_SUPPORTED'),
  SkuNotFound: () => create('SKU_NOT_FOUND', { field: 'skuId' }),
  InvalidOrderItem: () => create('ORDER_INVALID_ITEM'),
  StockExceeded: () => create('STOCK_EXCEEDED', { field: 'quantity' }),
} as const;
