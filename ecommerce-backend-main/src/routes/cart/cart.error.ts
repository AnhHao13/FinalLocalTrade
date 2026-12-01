import { HttpStatus } from '@nestjs/common';
import { ErrorMetadata } from 'src/shared/foundation';

export const CART_ERROR_REGISTRY = {
  CART_ITEM_NOT_FOUND: {
    errorCode: 'ECOMMERCE_CART_ITEM_NOT_FOUND',
    messageKey: 'Cart.ItemNotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Cart item not found.',
  },
  SKU_NOT_FOUND: {
    errorCode: 'ECOMMERCE_SKU_NOT_FOUND',
    messageKey: 'Product.SkuNotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'SKU not found.',
  },
  STOCK_EXCEEDED: {
    errorCode: 'ECOMMERCE_STOCK_EXCEEDED',
    messageKey: 'Cart.StockExceeded',
    status: HttpStatus.CONFLICT,
    description: 'Requested quantity exceeds available stock.',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type CartErrorKey = keyof typeof CART_ERROR_REGISTRY;
