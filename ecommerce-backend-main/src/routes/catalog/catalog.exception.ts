import { createErrorFactory } from 'src/shared/foundation';

import { CATALOG_ERROR_REGISTRY } from './catalog.constants';

const create = createErrorFactory(CATALOG_ERROR_REGISTRY);

export const CatalogErrors = {
  BrandNotFound: () => create('BRAND_NOT_FOUND', { field: 'brandId' }),
  CategoryNotFound: () => create('CATEGORY_NOT_FOUND', { field: 'categoryId' }),
  ProductNotFound: () => create('PRODUCT_NOT_FOUND', { field: 'productId' }),
  CategorySelfParent: () =>
    create('CATEGORY_SELF_PARENT', { field: 'parentCategoryId' }),
  ProductSlugConflict: () => create('PRODUCT_SLUG_CONFLICT'),
  CategoryBatchNotFound: () =>
    create('CATEGORY_BATCH_NOT_FOUND', { field: 'categoryIds' }),
} as const;
