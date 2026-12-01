import { HttpStatus } from '@nestjs/common';
import { ErrorMetadata } from 'src/shared/foundation';

export const POS_ERROR_REGISTRY = {
  POS_TAB_NOT_FOUND: {
    errorCode: 'ECOMMERCE_POS_TAB_NOT_FOUND',
    messageKey: 'Pos.TabNotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'POS tab not found.',
  },
  POS_TAB_ALREADY_CLOSED: {
    errorCode: 'ECOMMERCE_POS_TAB_ALREADY_CLOSED',
    messageKey: 'Pos.TabAlreadyClosed',
    status: HttpStatus.CONFLICT,
    description: 'POS tab is already closed.',
  },
  POS_TAB_ALREADY_CHECKED_OUT: {
    errorCode: 'ECOMMERCE_POS_TAB_ALREADY_CHECKED_OUT',
    messageKey: 'Pos.TabAlreadyCheckedOut',
    status: HttpStatus.CONFLICT,
    description: 'POS tab is already checked out.',
  },
  POS_TAB_EMPTY: {
    errorCode: 'ECOMMERCE_POS_TAB_EMPTY',
    messageKey: 'Pos.TabEmpty',
    status: HttpStatus.CONFLICT,
    description: 'POS tab has no items.',
  },
  POS_TAB_CUSTOMER_REQUIRED: {
    errorCode: 'ECOMMERCE_POS_TAB_CUSTOMER_REQUIRED',
    messageKey: 'Pos.CustomerRequired',
    status: HttpStatus.CONFLICT,
    description: 'Customer is required to checkout POS tab.',
  },
  CUSTOMER_NOT_FOUND: {
    errorCode: 'ECOMMERCE_CUSTOMER_NOT_FOUND',
    messageKey: 'Customer.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Customer not found.',
  },
  SHOP_NOT_FOUND: {
    errorCode: 'ECOMMERCE_SHOP_NOT_FOUND',
    messageKey: 'Shop.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Shop not found.',
  },
  SKU_NOT_FOUND: {
    errorCode: 'ECOMMERCE_SKU_NOT_FOUND',
    messageKey: 'Product.SkuNotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'SKU not found.',
  },
  SKU_NOT_BELONG_TO_SHOP: {
    errorCode: 'ECOMMERCE_SKU_NOT_BELONG_TO_SHOP',
    messageKey: 'Product.SkuNotBelongToShop',
    status: HttpStatus.CONFLICT,
    description: 'SKU does not belong to this shop.',
  },
  STOCK_EXCEEDED: {
    errorCode: 'ECOMMERCE_STOCK_EXCEEDED',
    messageKey: 'Cart.StockExceeded',
    status: HttpStatus.CONFLICT,
    description: 'Requested quantity exceeds available stock.',
  },
  ORDER_ALREADY_PROCESSING: {
    errorCode: 'ECOMMERCE_ORDER_ALREADY_PROCESSING',
    messageKey: 'Order.AlreadyProcessing',
    status: HttpStatus.CONFLICT,
    description: 'Order is already being created.',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type PosErrorKey = keyof typeof POS_ERROR_REGISTRY;
