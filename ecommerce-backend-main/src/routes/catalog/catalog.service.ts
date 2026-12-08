import { Injectable } from '@nestjs/common';

import { CACHE_KEYS } from 'src/shared/foundation';
import {
  buildUniqueSlug,
  isUniqueConstraintPrismaError,
} from 'src/shared/foundation';
import { Filter, PaginationWithSortType } from 'src/shared/http';
import { CacheService, PrismaService } from 'src/shared/platform';

import {
  CreateBrandRequestType,
  CreateCategoryRequestType,
  CreateProductRequestType,
  ProductSkuInputType,
  UpdateBrandRequestType,
  UpdateCategoryRequestType,
  UpdateProductRequestType,
} from './dto';
import { CatalogErrors } from './catalog.exception';
import { CatalogRepository } from './catalog.repo';

@Injectable()
export class CatalogService {
  constructor(
    private readonly catalogRepository: CatalogRepository,
    private readonly cacheService: CacheService,
    private readonly prismaService: PrismaService,
  ) {}

  // ─── Brands ────────────────────────────────────────────────────────

  /**
   * Get a paginated list of brands with optional filtering.
   */
  async getBrands({
    query,
    filters = [],
  }: {
    query: PaginationWithSortType;
    filters?: Filter[];
  }) {
    return this.catalogRepository.listBrands(query, filters);
  }

  /**
   * Retrieve a specific brand by its ID.
   * Throws if the brand does not exist.
   */
  async getBrandById(id: number) {
    const brand = await this.catalogRepository.findBrandById(id);
    if (!brand) {
      throw CatalogErrors.BrandNotFound();
    }

    return brand;
  }

  /**
   * Create a new brand and invalidate the catalog cache.
   */
  async createBrand(data: CreateBrandRequestType, createdById: number) {
    const brand = await this.catalogRepository.createBrand(data, createdById);
    await this.invalidateCatalogCache();
    return brand;
  }

  /**
   * Update an existing brand's details and invalidate the cache.
   */
  async updateBrand(
    id: number,
    data: UpdateBrandRequestType,
    updatedById: number,
  ) {
    await this.assertBrandExists(id);
    const brand = await this.catalogRepository.updateBrand(
      id,
      data,
      updatedById,
    );
    await this.invalidateCatalogCache();
    return brand;
  }

  /**
   * Soft delete a brand by ID.
   */
  async deleteBrand(id: number, deletedById: number) {
    await this.assertBrandExists(id);
    await this.catalogRepository.deleteBrand(id, deletedById);
    await this.invalidateCatalogCache();
  }

  // ─── Categories ────────────────────────────────────────────────────

  /**
   * Get a paginated list of categories with optional filtering.
   */
  async getCategories({
    query,
    filters = [],
  }: {
    query: PaginationWithSortType;
    filters?: Filter[];
  }) {
    return this.catalogRepository.listCategories(query, filters);
  }

  /**
   * Get the hierarchical category tree.
   * Cached to optimize frontend category menus.
   */
  async getCategoryTree() {
    return this.cacheService.getOrSet(
      CACHE_KEYS.category.tree(),
      () => this.catalogRepository.getCategoryTree(),
      1800,
    );
  }

  /**
   * Retrieve a specific category by its ID.
   * Throws if the category does not exist.
   */
  async getCategoryById(id: number) {
    const category = await this.catalogRepository.findCategoryById(id);
    if (!category) {
      throw CatalogErrors.CategoryNotFound();
    }

    return category;
  }

  /**
   * Create a new category, optionally nested under a parent category.
   */
  async createCategory(data: CreateCategoryRequestType, createdById: number) {
    if (data.parentCategoryId) {
      await this.assertCategoryExists(data.parentCategoryId);
    }

    const category = await this.catalogRepository.createCategory(
      data,
      createdById,
    );
    await this.invalidateCatalogCache();
    return category;
  }

  /**
   * Update a category's details.
   * Prevents a category from being set as its own parent.
   */
  async updateCategory(
    id: number,
    data: UpdateCategoryRequestType,
    updatedById: number,
  ) {
    await this.assertCategoryExists(id);
    if (data.parentCategoryId) {
      if (data.parentCategoryId === id) {
        throw CatalogErrors.CategorySelfParent();
      }
      await this.assertCategoryExists(data.parentCategoryId);
    }

    const category = await this.catalogRepository.updateCategory(
      id,
      data,
      updatedById,
    );
    await this.invalidateCatalogCache();
    return category;
  }

  /**
   * Soft delete a category by ID.
   */
  async deleteCategory(id: number, deletedById: number) {
    await this.assertCategoryExists(id);
    await this.catalogRepository.deleteCategory(id, deletedById);
    await this.invalidateCatalogCache();
  }

  // ─── Products ──────────────────────────────────────────────────────

  /**
   * Get a paginated list of products with optional filtering.
   * Can be scoped to public-only products for storefronts.
   */
  async getProducts({
    query,
    filters = [],
    publicOnly = false,
  }: {
    query: PaginationWithSortType;
    filters?: Filter[];
    publicOnly?: boolean;
  }) {
    return this.catalogRepository.listProducts(query, filters, publicOnly);
  }

  /**
   * Retrieve a specific product by its ID.
   * Cached to optimize read performance.
   */
  async getProductById(id: number, publicOnly = false) {
    if (publicOnly) {
      const published = await this.catalogRepository.findProductById(id, true);
      if (!published) throw CatalogErrors.ProductNotFound();
      return published;
    }
    const cacheKey = CACHE_KEYS.product.byId(id);
    const product = await this.cacheService.getOrSet(
      cacheKey,
      () => this.catalogRepository.findProductById(id, publicOnly),
      600,
    );

    if (!product) {
      throw CatalogErrors.ProductNotFound();
    }

    return product;
  }

  /**
   * Create a new product with associated SKUs, verifying brand and categories.
   */
  async createProduct(data: CreateProductRequestType, createdById: number) {
    await this.assertBrandExists(data.brandId);
    await this.assertCategoriesExist(data.categoryIds);

    const payload = this.prepareProductPayload(
      data,
    ) as CreateProductRequestType;

    try {
      const product = await this.catalogRepository.createProduct(
        payload,
        createdById,
      );
      await this.invalidateCatalogCache();
      return product;
    } catch (error) {
      if (isUniqueConstraintPrismaError(error)) {
        throw CatalogErrors.ProductSlugConflict();
      }
      throw error;
    }
  }

  /**
   * Update an existing product's details.
   */
  async updateProduct(
    id: number,
    data: UpdateProductRequestType,
    updatedById: number,
  ) {
    await this.getProductById(id);

    if (data.brandId !== undefined) {
      await this.assertBrandExists(data.brandId);
    }
    if (data.categoryIds !== undefined) {
      await this.assertCategoriesExist(data.categoryIds);
    }

    const payload = this.prepareProductPayload(
      data,
      id,
    ) as UpdateProductRequestType;

    try {
      const product = await this.catalogRepository.updateProduct(
        id,
        payload,
        updatedById,
      );
      await this.invalidateCatalogCache();
      return product;
    } catch (error) {
      if (isUniqueConstraintPrismaError(error)) {
        throw CatalogErrors.ProductSlugConflict();
      }
      throw error;
    }
  }

  /**
   * Publish a product to make it visible on the storefront.
   */
  async publishProduct(id: number, updatedById: number) {
    await this.getProductById(id);
    const product = await this.catalogRepository.publishProduct(
      id,
      updatedById,
    );
    await this.invalidateCatalogCache();
    return product;
  }

  /**
   * Unpublish a product to hide it from the storefront.
   */
  async unpublishProduct(id: number, updatedById: number) {
    await this.getProductById(id);
    const product = await this.catalogRepository.unpublishProduct(
      id,
      updatedById,
    );
    await this.invalidateCatalogCache();
    return product;
  }

  /**
   * Soft delete a product by ID.
   */
  async deleteProduct(id: number, deletedById: number) {
    await this.getProductById(id);
    await this.catalogRepository.deleteProduct(id, deletedById);
    await this.invalidateCatalogCache();
  }

  // ─── Internal Helpers ──────────────────────────────────────────────

  /**
   * Check if a brand exists, throw if it does not.
   */
  private async assertBrandExists(brandId: number) {
    const brand = await this.prismaService.brand.findFirst({
      where: { id: brandId, deletedAt: null },
      select: { id: true },
    });
    if (!brand) {
      throw CatalogErrors.BrandNotFound();
    }
  }

  /**
   * Check if a category exists, throw if it does not.
   */
  private async assertCategoryExists(categoryId: number) {
    const category = await this.prismaService.category.findFirst({
      where: { id: categoryId, deletedAt: null },
      select: { id: true },
    });
    if (!category) {
      throw CatalogErrors.CategoryNotFound();
    }
  }

  /**
   * Check if multiple categories exist in bulk, throw if any are missing.
   */
  private async assertCategoriesExist(categoryIds: number[]) {
    if (categoryIds.length === 0) {
      return;
    }

    const count = await this.prismaService.category.count({
      where: {
        id: { in: categoryIds },
        deletedAt: null,
      },
    });

    if (count !== categoryIds.length) {
      throw CatalogErrors.CategoryBatchNotFound();
    }
  }

  /**
   * Prepare the product payload, generating a unique slug if not provided.
   */
  private prepareProductPayload(
    data: CreateProductRequestType | UpdateProductRequestType,
    productId?: number,
  ) {
    const payload = { ...data };
    if (payload.name && payload.slug === undefined) {
      const suffix = productId ? String(productId) : Date.now().toString(36);
      payload.slug = buildUniqueSlug(payload.name, suffix);
    }

    if (payload.skus) {
      payload.skus = payload.skus.map((sku, index) =>
        this.prepareSkuPayload(sku, payload.slug, index),
      );
    }

    return payload;
  }

  /**
   * Prepare a SKU payload, generating a default SKU value if not provided.
   */
  private prepareSkuPayload(
    sku: ProductSkuInputType,
    slug: string | undefined,
    index: number,
  ): ProductSkuInputType {
    return {
      ...sku,
      value:
        sku.value?.trim() ||
        `${slug ?? 'sku'}-${String(index + 1).padStart(2, '0')}`,
    };
  }

  /**
   * Invalidate all catalog-related caches after a mutation.
   */
  private async invalidateCatalogCache() {
    await Promise.all([
      this.cacheService.invalidateByPrefix(CACHE_KEYS.brand.PREFIX),
      this.cacheService.invalidateByPrefix(CACHE_KEYS.category.PREFIX),
      this.cacheService.invalidateByPrefix(CACHE_KEYS.product.PREFIX),
      this.cacheService.invalidateByPrefix(CACHE_KEYS.sku.PREFIX),
    ]);
  }
}
