import { Injectable } from '@nestjs/common';

import { PrismaService } from 'src/shared/platform';
import {
  Filter,
  PaginationQueryBuilder,
  PaginationWithSortType,
} from 'src/shared/http';

import {
  BRAND_ALLOWED_FILTER_FIELDS,
  BRAND_ALLOWED_SORT_FIELDS,
  CATEGORY_ALLOWED_FILTER_FIELDS,
  CATEGORY_ALLOWED_SORT_FIELDS,
  CreateBrandRequestType,
  CreateCategoryRequestType,
  CreateProductRequestType,
  PRODUCT_ALLOWED_FILTER_FIELDS,
  PRODUCT_ALLOWED_SORT_FIELDS,
  UpdateBrandRequestType,
  UpdateCategoryRequestType,
  UpdateProductRequestType,
} from './dto';

@Injectable()
export class CatalogRepository {
  constructor(private readonly prismaService: PrismaService) {}

  private readonly brandInclude = {
    brandTranslations: {
      where: { deletedAt: null },
      orderBy: { languageId: 'asc' as const },
    },
  };

  private readonly categoryInclude = {
    categoryTranslations: {
      where: { deletedAt: null },
      orderBy: { languageId: 'asc' as const },
    },
    parentCategory: {
      select: { id: true, name: true, logo: true },
    },
    childrenCategories: {
      where: { deletedAt: null },
      select: { id: true, name: true, logo: true, parentCategoryId: true },
      orderBy: { name: 'asc' as const },
    },
  };

  private readonly productInclude = {
    brand: {
      select: { id: true, name: true, logo: true },
    },
    categories: {
      where: { deletedAt: null },
      select: { id: true, name: true, logo: true, parentCategoryId: true },
      orderBy: { name: 'asc' as const },
    },
    skus: {
      where: { deletedAt: null },
      orderBy: { id: 'asc' as const },
    },
    productTranslations: {
      where: { deletedAt: null },
      orderBy: { languageId: 'asc' as const },
    },
  };

  // ─── Brands ────────────────────────────────────────────────────────

  /**
   * Fetch a paginated list of brands from the database.
   */
  async listBrands(query: PaginationWithSortType, filters: Filter[] = []) {
    const builder = new PaginationQueryBuilder({
      ...query,
      filters,
      allowedFilterFields: BRAND_ALLOWED_FILTER_FIELDS,
      allowedSortFields: BRAND_ALLOWED_SORT_FIELDS,
      baseWhere: { deletedAt: null },
    });

    const [items, totalItems] = await Promise.all([
      this.prismaService.brand.findMany({
        where: builder.where,
        orderBy: builder.orderBy,
        skip: builder.skip,
        take: builder.take,
        include: this.brandInclude,
      }),
      this.prismaService.brand.count({ where: builder.where }),
    ]);

    return builder.createResponse(items, totalItems);
  }

  /**
   * Find a brand by ID, including its translations.
   */
  async findBrandById(id: number) {
    return this.prismaService.brand.findFirst({
      where: { id, deletedAt: null },
      include: this.brandInclude,
    });
  }

  /**
   * Create a new brand with translations.
   */
  async createBrand(data: CreateBrandRequestType, createdById: number) {
    return this.prismaService.brand.create({
      data: {
        name: data.name,
        logo: data.logo,
        createdById,
        brandTranslations: {
          create: data.translations.map((translation) => ({
            ...translation,
            createdById,
          })),
        },
      },
      include: this.brandInclude,
    });
  }

  /**
   * Update an existing brand and its translations transactionally.
   */
  async updateBrand(
    id: number,
    data: UpdateBrandRequestType,
    updatedById: number,
  ) {
    return this.prismaService.$transaction(async (tx) => {
      await tx.brand.update({
        where: { id, deletedAt: null },
        data: {
          ...(data.name !== undefined && { name: data.name }),
          ...(data.logo !== undefined && { logo: data.logo }),
          updatedById,
        },
      });

      if (data.translations) {
        await tx.brandTranslation.updateMany({
          where: { brandId: id, deletedAt: null },
          data: { deletedAt: new Date(), deletedById: updatedById },
        });

        if (data.translations.length > 0) {
          await tx.brandTranslation.createMany({
            data: data.translations.map((translation) => ({
              ...translation,
              brandId: id,
              createdById: updatedById,
            })),
          });
        }
      }

      return tx.brand.findFirst({
        where: { id, deletedAt: null },
        include: this.brandInclude,
      });
    });
  }

  /**
   * Soft delete a brand and its translations transactionally.
   */
  async deleteBrand(id: number, deletedById: number) {
    return this.prismaService.$transaction(async (tx) => {
      await tx.brandTranslation.updateMany({
        where: { brandId: id, deletedAt: null },
        data: { deletedAt: new Date(), deletedById },
      });

      return tx.brand.update({
        where: { id, deletedAt: null },
        data: { deletedAt: new Date(), deletedById },
      });
    });
  }

  // ─── Categories ────────────────────────────────────────────────────

  /**
   * Fetch a paginated list of categories from the database.
   */
  async listCategories(query: PaginationWithSortType, filters: Filter[] = []) {
    const builder = new PaginationQueryBuilder({
      ...query,
      filters,
      allowedFilterFields: CATEGORY_ALLOWED_FILTER_FIELDS,
      allowedSortFields: CATEGORY_ALLOWED_SORT_FIELDS,
      baseWhere: { deletedAt: null },
    });

    const [items, totalItems] = await Promise.all([
      this.prismaService.category.findMany({
        where: builder.where,
        orderBy: builder.orderBy,
        skip: builder.skip,
        take: builder.take,
        include: this.categoryInclude,
      }),
      this.prismaService.category.count({ where: builder.where }),
    ]);

    return builder.createResponse(items, totalItems);
  }

  /**
   * Fetch the full hierarchical category tree (up to 3 levels deep).
   */
  async getCategoryTree() {
    return this.prismaService.category.findMany({
      where: { deletedAt: null, parentCategoryId: null },
      orderBy: { name: 'asc' },
      include: {
        ...this.categoryInclude,
        childrenCategories: {
          where: { deletedAt: null },
          include: {
            childrenCategories: {
              where: { deletedAt: null },
              select: {
                id: true,
                name: true,
                logo: true,
                parentCategoryId: true,
              },
              orderBy: { name: 'asc' },
            },
          },
          orderBy: { name: 'asc' },
        },
      },
    });
  }

  /**
   * Find a category by ID, including translations and parent/child relationships.
   */
  async findCategoryById(id: number) {
    return this.prismaService.category.findFirst({
      where: { id, deletedAt: null },
      include: this.categoryInclude,
    });
  }

  /**
   * Create a new category with translations.
   */
  async createCategory(data: CreateCategoryRequestType, createdById: number) {
    return this.prismaService.category.create({
      data: {
        name: data.name,
        logo: data.logo ?? null,
        parentCategoryId: data.parentCategoryId ?? null,
        createdById,
        categoryTranslations: {
          create: data.translations.map((translation) => ({
            ...translation,
            createdById,
          })),
        },
      },
      include: this.categoryInclude,
    });
  }

  /**
   * Update a category and its translations transactionally.
   */
  async updateCategory(
    id: number,
    data: UpdateCategoryRequestType,
    updatedById: number,
  ) {
    return this.prismaService.$transaction(async (tx) => {
      await tx.category.update({
        where: { id, deletedAt: null },
        data: {
          ...(data.name !== undefined && { name: data.name }),
          ...(data.logo !== undefined && { logo: data.logo }),
          ...(data.parentCategoryId !== undefined && {
            parentCategoryId: data.parentCategoryId,
          }),
          updatedById,
        },
      });

      if (data.translations) {
        await tx.categoryTranslation.updateMany({
          where: { categoryId: id, deletedAt: null },
          data: { deletedAt: new Date(), deletedById: updatedById },
        });

        if (data.translations.length > 0) {
          await tx.categoryTranslation.createMany({
            data: data.translations.map((translation) => ({
              ...translation,
              categoryId: id,
              createdById: updatedById,
            })),
          });
        }
      }

      return tx.category.findFirst({
        where: { id, deletedAt: null },
        include: this.categoryInclude,
      });
    });
  }

  /**
   * Soft delete a category, its translations, and unlink child categories transactionally.
   */
  async deleteCategory(id: number, deletedById: number) {
    return this.prismaService.$transaction(async (tx) => {
      await tx.categoryTranslation.updateMany({
        where: { categoryId: id, deletedAt: null },
        data: { deletedAt: new Date(), deletedById },
      });

      await tx.category.updateMany({
        where: { parentCategoryId: id, deletedAt: null },
        data: { parentCategoryId: null, updatedById: deletedById },
      });

      return tx.category.update({
        where: { id, deletedAt: null },
        data: { deletedAt: new Date(), deletedById },
      });
    });
  }

  // ─── Products ──────────────────────────────────────────────────────

  /**
   * Fetch a paginated list of products from the database, optionally scoped to published.
   */
  async listProducts(
    query: PaginationWithSortType,
    filters: Filter[] = [],
    publicOnly = false,
  ) {
    const builder = new PaginationQueryBuilder({
      ...query,
      filters,
      allowedFilterFields: PRODUCT_ALLOWED_FILTER_FIELDS,
      allowedSortFields: PRODUCT_ALLOWED_SORT_FIELDS,
      baseWhere: {
        deletedAt: null,
        ...(publicOnly
          ? {
              publishedAt: { not: null },
              AND: [
                {
                  OR: [
                    { ocop: null },
                    { ocop: { status: 'VERIFIED' as const } },
                  ],
                },
              ],
            }
          : {}),
      },
    });

    const [items, totalItems] = await Promise.all([
      this.prismaService.product.findMany({
        where: builder.where,
        orderBy: builder.orderBy,
        skip: builder.skip,
        take: builder.take,
        include: this.productInclude,
      }),
      this.prismaService.product.count({ where: builder.where }),
    ]);

    return builder.createResponse(items, totalItems);
  }

  /**
   * Find a product by ID, including its SKUs, categories, brand, and translations.
   */
  async findProductById(id: number, publicOnly = false) {
    return this.prismaService.product.findFirst({
      where: {
        id,
        deletedAt: null,
        ...(publicOnly
          ? {
              publishedAt: { not: null },
              OR: [{ ocop: null }, { ocop: { status: 'VERIFIED' } }],
            }
          : {}),
      },
      include: this.productInclude,
    });
  }

  /**
   * Create a new product with all its relationships (translations, SKUs, categories).
   */
  async createProduct(data: CreateProductRequestType, createdById: number) {
    return this.prismaService.product.create({
      data: {
        name: data.name,
        slug: data.slug,
        basePrice: data.basePrice,
        virtualPrice: data.virtualPrice,
        brandId: data.brandId,
        images: data.images,
        variants: data.variants,
        createdById,
        categories: {
          connect: data.categoryIds.map((id) => ({ id })),
        },
        productTranslations: {
          create: data.translations.map((translation) => ({
            ...translation,
            createdById,
          })),
        },
        skus: {
          create: data.skus.map((sku) => ({
            value: sku.value ?? '',
            price: sku.price,
            stock: sku.stock,
            image: sku.image,
            barcode: sku.barcode,
            createdById,
          })),
        },
      },
      include: this.productInclude,
    });
  }

  /**
   * Update a product and its relationships transactionally, carefully merging SKU updates.
   */
  async updateProduct(
    id: number,
    data: UpdateProductRequestType,
    updatedById: number,
  ) {
    return this.prismaService.$transaction(async (tx) => {
      await tx.product.update({
        where: { id, deletedAt: null },
        data: {
          ...(data.name !== undefined && { name: data.name }),
          ...(data.slug !== undefined && { slug: data.slug }),
          ...(data.basePrice !== undefined && { basePrice: data.basePrice }),
          ...(data.virtualPrice !== undefined && {
            virtualPrice: data.virtualPrice,
          }),
          ...(data.brandId !== undefined && { brandId: data.brandId }),
          ...(data.images !== undefined && { images: data.images }),
          ...(data.variants !== undefined && { variants: data.variants }),
          ...(data.categoryIds !== undefined && {
            categories: {
              set: data.categoryIds.map((categoryId) => ({ id: categoryId })),
            },
          }),
          updatedById,
        },
      });

      if (data.translations) {
        await tx.productTranslation.updateMany({
          where: { productId: id, deletedAt: null },
          data: { deletedAt: new Date(), deletedById: updatedById },
        });

        if (data.translations.length > 0) {
          await tx.productTranslation.createMany({
            data: data.translations.map((translation) => ({
              ...translation,
              productId: id,
              createdById: updatedById,
            })),
          });
        }
      }

      if (data.skus) {
        const existingSkus = await tx.sKU.findMany({
          where: { productId: id, deletedAt: null },
          select: { id: true },
        });
        const retainedSkuIds = data.skus
          .filter((sku) => sku.id !== undefined)
          .map((sku) => sku.id as number);

        for (const sku of data.skus) {
          if (sku.id) {
            await tx.sKU.update({
              where: { id: sku.id, deletedAt: null },
              data: {
                ...(sku.value !== undefined && { value: sku.value }),
                price: sku.price,
                stock: sku.stock,
                image: sku.image,
                barcode: sku.barcode,
                version: { increment: 1 },
                updatedById,
              },
            });
          } else {
            await tx.sKU.create({
              data: {
                productId: id,
                value: sku.value ?? '',
                price: sku.price,
                stock: sku.stock,
                image: sku.image,
                barcode: sku.barcode,
                createdById: updatedById,
              },
            });
          }
        }

        const removedSkuIds = existingSkus
          .map((sku) => sku.id)
          .filter((skuId) => !retainedSkuIds.includes(skuId));
        if (removedSkuIds.length > 0) {
          await tx.sKU.updateMany({
            where: { id: { in: removedSkuIds }, deletedAt: null },
            data: { deletedAt: new Date(), deletedById: updatedById },
          });
        }
      }

      return tx.product.findFirst({
        where: { id, deletedAt: null },
        include: this.productInclude,
      });
    });
  }

  /**
   * Mark a product as published (visible on storefront).
   */
  async publishProduct(id: number, updatedById: number) {
    return this.prismaService.product.update({
      where: { id, deletedAt: null },
      data: {
        publishedAt: new Date(),
        updatedById,
      },
      include: this.productInclude,
    });
  }

  /**
   * Mark a product as unpublished (hidden from storefront).
   */
  async unpublishProduct(id: number, updatedById: number) {
    return this.prismaService.product.update({
      where: { id, deletedAt: null },
      data: {
        publishedAt: null,
        updatedById,
      },
      include: this.productInclude,
    });
  }

  /**
   * Soft delete a product, its translations, and SKUs transactionally.
   */
  async deleteProduct(id: number, deletedById: number) {
    return this.prismaService.$transaction(async (tx) => {
      await tx.productTranslation.updateMany({
        where: { productId: id, deletedAt: null },
        data: { deletedAt: new Date(), deletedById },
      });
      await tx.sKU.updateMany({
        where: { productId: id, deletedAt: null },
        data: { deletedAt: new Date(), deletedById },
      });

      return tx.product.update({
        where: { id, deletedAt: null },
        data: { deletedAt: new Date(), deletedById },
      });
    });
  }
}
