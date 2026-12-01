import { HttpStatus } from '@nestjs/common';
import { ErrorMetadata } from 'src/shared/foundation';

export const ORDER_ERROR_REGISTRY = {
  ORDER_ALREADY_PROCESSING: {
    errorCode: 'ECOMMERCE_ORDER_ALREADY_PROCESSING',
    messageKey: 'Order.AlreadyProcessing',
    status: HttpStatus.CONFLICT,
    description: 'Order is already being created.',
  },
  CART_ITEMS_NOT_FOUND: {
    errorCode: 'ECOMMERCE_CART_ITEMS_NOT_FOUND',
    messageKey: 'Order.CartItemsNotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'One or more cart items were not found.',
  },
  ORDER_NOT_FOUND: {
    errorCode: 'ECOMMERCE_ORDER_NOT_FOUND',
    messageKey: 'Order.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Order not found.',
  },
  ORDER_NOT_CANCELLABLE: {
    errorCode: 'ECOMMERCE_ORDER_NOT_CANCELLABLE',
    messageKey: 'Order.NotCancellable',
    status: HttpStatus.CONFLICT,
    description: 'Order cannot be cancelled in current state.',
  },
  ORDER_LINES_REQUIRED: {
    errorCode: 'ECOMMERCE_ORDER_LINES_REQUIRED',
    messageKey: 'Order.LinesRequired',
    status: HttpStatus.CONFLICT,
    description: 'Order must contain at least one item.',
  },
  SHIPPING_RECEIVER_REQUIRED: {
    errorCode: 'ECOMMERCE_SHIPPING_RECEIVER_REQUIRED',
    messageKey: 'Order.ShippingReceiverRequired',
    status: HttpStatus.CONFLICT,
    description: 'Shipping receiver information is required.',
  },
  SHIPPING_ADDRESS_NOT_FOUND: {
    errorCode: 'ECOMMERCE_SHIPPING_ADDRESS_NOT_FOUND',
    messageKey: 'Order.ShippingAddressNotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Shipping address not found.',
  },
  POS_TAB_ALREADY_CHECKED_OUT: {
    errorCode: 'ECOMMERCE_POS_TAB_ALREADY_CHECKED_OUT',
    messageKey: 'Pos.TabAlreadyCheckedOut',
    status: HttpStatus.CONFLICT,
    description: 'POS tab is already checked out.',
  },
  POS_TAB_MULTI_SHOP_NOT_SUPPORTED: {
    errorCode: 'ECOMMERCE_POS_TAB_MULTI_SHOP_NOT_SUPPORTED',
    messageKey: 'Pos.MultiShopNotSupported',
    status: HttpStatus.CONFLICT,
    description: 'POS checkout cannot contain products from multiple shops.',
  },
  SKU_NOT_FOUND: {
    errorCode: 'ECOMMERCE_SKU_NOT_FOUND',
    messageKey: 'Product.SkuNotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'SKU not found.',
  },
  ORDER_INVALID_ITEM: {
    errorCode: 'ECOMMERCE_ORDER_INVALID_ITEM',
    messageKey: 'Order.InvalidItem',
    status: HttpStatus.CONFLICT,
    description: 'Order contains invalid item data.',
  },
  STOCK_EXCEEDED: {
    errorCode: 'ECOMMERCE_STOCK_EXCEEDED',
    messageKey: 'Cart.StockExceeded',
    status: HttpStatus.CONFLICT,
    description: 'Requested quantity exceeds available stock.',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type OrderErrorKey = keyof typeof ORDER_ERROR_REGISTRY;
