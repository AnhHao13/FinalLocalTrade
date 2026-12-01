import { HttpStatus } from '@nestjs/common';

import { ErrorMetadata } from 'src/shared/foundation';

export const CATALOG_SUCCESS = {
  BRAND_CREATED: 'Brand.Created',
  BRAND_UPDATED: 'Brand.Updated',
  BRAND_DELETED: 'Brand.Deleted',
  CATEGORY_CREATED: 'Category.Created',
  CATEGORY_UPDATED: 'Category.Updated',
  CATEGORY_DELETED: 'Category.Deleted',
  PRODUCT_CREATED: 'Product.Created',
  PRODUCT_UPDATED: 'Product.Updated',
  PRODUCT_PUBLISHED: 'Product.Published',
  PRODUCT_UNPUBLISHED: 'Product.Unpublished',
  PRODUCT_DELETED: 'Product.Deleted',
} as const;

export type CatalogSuccessKey = keyof typeof CATALOG_SUCCESS;

export const CATALOG_ERROR_REGISTRY = {
  BRAND_NOT_FOUND: {
    errorCode: 'CATALOG_BRAND_NOT_FOUND',
    messageKey: 'Catalog.BrandNotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Brand not found.',
  },
  CATEGORY_NOT_FOUND: {
    errorCode: 'CATALOG_CATEGORY_NOT_FOUND',
    messageKey: 'Catalog.CategoryNotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Category not found.',
  },
  PRODUCT_NOT_FOUND: {
    errorCode: 'CATALOG_PRODUCT_NOT_FOUND',
    messageKey: 'Catalog.ProductNotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Product not found.',
  },
  CATEGORY_SELF_PARENT: {
    errorCode: 'CATALOG_CATEGORY_SELF_PARENT',
    messageKey: 'Catalog.CategorySelfParent',
    status: HttpStatus.CONFLICT,
    description: 'Category cannot be its own parent.',
  },
  PRODUCT_SLUG_CONFLICT: {
    errorCode: 'CATALOG_PRODUCT_SLUG_CONFLICT',
    messageKey: 'Catalog.ProductSlugConflict',
    status: HttpStatus.CONFLICT,
    description: 'Product slug or barcode already exists.',
  },
  CATEGORY_BATCH_NOT_FOUND: {
    errorCode: 'CATALOG_CATEGORY_BATCH_NOT_FOUND',
    messageKey: 'Catalog.CategoryBatchNotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'One or more categories were not found.',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type CatalogErrorKey = keyof typeof CATALOG_ERROR_REGISTRY;
