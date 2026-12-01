# Hướng dẫn triển khai tính năng mới

Tài liệu này mô tả đầy đủ các bước triển khai một module mới (lấy **Products** làm ví dụ), bao gồm quy ước đặt tên, cấu trúc tệp, mẫu code và cách kết nối vào hệ thống.

---

## Mục lục

1. [Cấu trúc thư mục và đặt tên tệp](#1-folder-structure--file-naming)
2. [Prisma Schema](#2-prisma-schema)
3. [Model File (`product.model.ts`)](#3-model-file)
4. [Exception File (`product.exception.ts`)](#4-exception-file)
5. [Error & Success Constants](#5-error--success-constants)
6. [DTOs (`dto/`)](#6-dtos)
7. [Repository (`product.repo.ts`)](#7-repository)
8. [Service (`product.service.ts`)](#8-service)
9. [Controller (`product.controller.ts`)](#9-controller)
10. [Module (`product.module.ts`)](#10-module)
11. [Khai báo vào AppModule](#11-wire-into-appmodule)
12. [i18n Messages](#12-i18n-messages)
13. [Cache Keys & TTL](#13-cache-keys--ttl)
14. [Tóm tắt quy ước đặt tên](#14-naming-conventions-summary)

---

## 1. Cấu trúc thư mục và đặt tên tệp

Tạo thư mục `src/routes/product/` với cấu trúc sau:

```
src/routes/product/
├── dto/
│   ├── index.ts                    # Barrel exports for all DTOs
│   ├── create-product.dto.ts       # Create request DTO
│   ├── update-product.dto.ts       # Update request DTO
│   └── get-product.dto.ts          # Params, query, response DTOs
├── product.controller.ts           # Routes, decorators, param extraction
├── product.service.ts              # Business logic, error handling
├── product.repo.ts                 # All Prisma queries for this domain
├── product.model.ts                # Zod schema + inferred TypeScript type
├── product.module.ts               # NestJS module registration
└── product.exception.ts            # Domain error factory
```

**Quy tắc đặt tên:**

- Thư mục module dùng dạng **số ít** (`product/`, không dùng `products/`).
- Tên tệp dùng **kebab-case**, tiền tố theo module (`product.service.ts`).
- DTO theo mẫu **verb-entity** (`create-product.dto.ts`, `get-product.dto.ts`).
- Tất cả barrel export đặt tại `dto/index.ts`.

---

## 2. Prisma Schema

Thêm model trong `prisma/schema.prisma`:

```prisma
model Product {
  id            Int       @id @default(autoincrement())
  name          String    @db.VarChar(500)
  description   String?   @db.Text
  basePrice     Decimal   @db.Decimal(10, 2)
  virtualPrice  Decimal?  @db.Decimal(10, 2)

  brandId       Int
  brand         Brand     @relation(fields: [brandId], references: [id])

  images        String[]

  createdById   Int?
  updatedById   Int?
  deletedById   Int?
  createdBy     User?     @relation("ProductCreatedBy", fields: [createdById], references: [id])
  updatedBy     User?     @relation("ProductUpdatedBy", fields: [updatedById], references: [id])
  deletedBy     User?     @relation("ProductDeletedBy", fields: [deletedById], references: [id])

  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
  deletedAt     DateTime?

  @@index([brandId])
  @@index([deletedAt])
}
```

Sau đó chạy migrate:

```bash
pnpm prisma migrate dev --name add_product_model
```

Xem thêm chi tiết tại `docs/prisma-migrate.md`.

---

## 3. Tệp model

**`src/routes/product/product.model.ts`** — Zod là nguồn dữ liệu chuẩn duy nhất (single source of truth).

```typescript
import { z } from 'zod';

export const ProductSchema = z.object({
  id: z.number(),
  name: z.string().max(500),
  description: z.string().nullable(),
  basePrice: z.number().positive(),
  virtualPrice: z.number().positive().nullable(),
  brandId: z.number().positive(),
  images: z.array(z.string()),
  createdById: z.number().nullable(),
  updatedById: z.number().nullable(),
  deletedById: z.number().nullable(),
  createdAt: z.date(),
  updatedAt: z.date(),
  deletedAt: z.date().nullable(),
});

export type ProductType = z.infer<typeof ProductSchema>;
```

**Quy ước:**

- Schema name: `PascalCase` + `Schema` suffix → `ProductSchema`
- Type name: `PascalCase` + `Type` suffix → `ProductType`
- Luôn suy luận type từ schema: `z.infer<typeof ...>`.
- Không khai báo interface TypeScript rời cho model.

---

## 4. Tệp exception

**`src/routes/product/product.exception.ts`** — Sử dụng shared error factory pattern.

```typescript
import { createErrorFactory } from 'src/shared/foundation';
import { PRODUCT_ERROR_REGISTRY } from './product.constants';

const create = createErrorFactory(PRODUCT_ERROR_REGISTRY);

export const ProductErrors = {
  NotFound: () => create('PRODUCT_NOT_FOUND', { field: 'id' }),
  AlreadyExists: () => create('PRODUCT_ALREADY_EXISTS', { field: 'name' }),
} as const;
```

**Quy ước:**

- Error object: `{ModuleName}Errors` → `ProductErrors`
- Each method returns a function: `() => create('KEY', options)`
- `as const` giúp thu hẹp type chính xác.

---

## 5. Hằng số lỗi và thành công

### Danh mục lỗi

Create **`src/routes/product/product.constants.ts`**:

```typescript
import { HttpStatus } from '@nestjs/common';
import type { ErrorMetadata, ErrorRegistry } from 'src/shared/foundation';

export const PRODUCT_ERROR_REGISTRY = {
  PRODUCT_NOT_FOUND: {
    errorCode: 'PROD001',
    messageKey: 'Error.ProductNotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Product does not exist or has been deleted',
  },
  PRODUCT_ALREADY_EXISTS: {
    errorCode: 'PROD002',
    messageKey: 'Error.ProductAlreadyExists',
    status: HttpStatus.CONFLICT,
    description: 'A product with this name already exists',
  },
} as const satisfies ErrorRegistry;
export const PRODUCT_SUCCESS = {
  CREATE_SUCCESS: 'Success.ProductCreated',
  UPDATE_SUCCESS: 'Success.ProductUpdated',
  DELETE_SUCCESS: 'Success.ProductDeleted',
} as const;
```

**Quy ước:**

- Error registry: `{MODULE}_ERROR_REGISTRY` (SCREAMING_SNAKE_CASE)
- Error code: short prefix + number → `PROD001`
- Message key: `Error.{PascalCaseMessage}` or `Success.{PascalCaseMessage}`
- Success constants: `{MODULE}_SUCCESS`
- Route-specific error/success constants phải để local trong module, không đưa vào `src/shared`.

---

## 6. DTO

### DTO tạo mới — `dto/create-product.dto.ts`

```typescript
import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { ProductSchema } from '../product.model';

export const CreateProductRequestSchema = ProductSchema.pick({
  name: true,
  description: true,
  basePrice: true,
  virtualPrice: true,
  brandId: true,
  images: true,
}).strict();

export type CreateProductRequestType = z.infer<
  typeof CreateProductRequestSchema
>;

export class CreateProductRequestDto extends createZodDto(
  CreateProductRequestSchema,
) {}
```

### DTO cập nhật — `dto/update-product.dto.ts`

```typescript
import { createZodDto } from 'nestjs-zod';
import z from 'zod';
import { CreateProductRequestSchema } from './create-product.dto';

export const UpdateProductRequestSchema = CreateProductRequestSchema.partial();

export type UpdateProductRequestType = z.infer<
  typeof UpdateProductRequestSchema
>;

export class UpdateProductRequestDto extends createZodDto(
  UpdateProductRequestSchema,
) {}
```

### DTO lấy dữ liệu/phản hồi — `dto/get-product.dto.ts`

```typescript
import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { ProductSchema } from '../product.model';
import { createPaginatedResponseSchema } from 'src/shared/http';

/** Allowed filter fields for product list queries */
export const PRODUCT_ALLOWED_FILTER_FIELDS = ['name', 'brandId'];

/** Allowed sort fields for product list queries */
export const PRODUCT_ALLOWED_SORT_FIELDS = [
  'id',
  'name',
  'basePrice',
  'createdAt',
  'updatedAt',
];

export const GetProductsResponseSchema =
  createPaginatedResponseSchema(ProductSchema);
export type GetProductsResponseType = z.infer<typeof GetProductsResponseSchema>;
export class GetProductsResponseDto extends createZodDto(
  GetProductsResponseSchema,
) {}

export const GetProductParamsSchema = z
  .object({
    productId: z.coerce.number(),
  })
  .strict();
export type GetProductParamsType = z.infer<typeof GetProductParamsSchema>;
export class GetProductParamsDto extends createZodDto(GetProductParamsSchema) {}

export const GetProductDetailResponseSchema = ProductSchema;
export type GetProductDetailResponseType = z.infer<
  typeof GetProductDetailResponseSchema
>;
export class GetProductDetailResponseDto extends createZodDto(
  GetProductDetailResponseSchema,
) {}
```

### Barrel export — `dto/index.ts`

```typescript
export * from './create-product.dto';
export * from './update-product.dto';
export * from './get-product.dto';
```

**Quy ước:**

- Request schemas: `{Action}{Entity}RequestSchema` → `CreateProductRequestSchema`
- Response schemas: `Get{Entity}ResponseSchema` or `{Entity}DetailResponseSchema`
- DTO classes: same name but with `Dto` suffix → `CreateProductRequestDto`
- Type aliases: same name with `Type` suffix → `CreateProductRequestType`
- Dùng `.pick()` / `.omit()` / `.partial()` từ schema gốc, không lặp trường thủ công.
- Dùng `.strict()` cho schema nội dung yêu cầu để loại bỏ thuộc tính không hợp lệ.
- Filter/sort field arrays: `{MODULE}_ALLOWED_FILTER_FIELDS` / `{MODULE}_ALLOWED_SORT_FIELDS`

---

## 7. Repository

**`src/routes/product/product.repo.ts`** — Kế thừa `BaseRepository`.

```typescript
import { Injectable } from '@nestjs/common';

import { BaseRepository } from 'src/shared/data';
import { PrismaService } from 'src/shared/platform';

import { ProductType } from './product.model';
import {
  PRODUCT_ALLOWED_FILTER_FIELDS,
  PRODUCT_ALLOWED_SORT_FIELDS,
  CreateProductRequestType,
  UpdateProductRequestType,
} from './dto';

@Injectable()
export class ProductRepository extends BaseRepository<
  ProductType,
  CreateProductRequestType,
  UpdateProductRequestType
> {
  protected readonly modelName = 'product';

  constructor(prismaService: PrismaService) {
    super(prismaService, {
      allowedFilterFields: PRODUCT_ALLOWED_FILTER_FIELDS,
      allowedSortFields: PRODUCT_ALLOWED_SORT_FIELDS,
    });
  }

  // Override base methods only when custom behavior is needed, e.g.:
  // async findById(id: number) {
  //   return this.prismaService.product.findFirst({
  //     where: { id, deletedAt: null },
  //     include: { brand: true },
  //   });
  // }
}
```

**Quy ước:**

- Class: `{Entity}Repository` → `ProductRepository`
- Extends `BaseRepository<ModelType, CreateType, UpdateType>`
- `modelName` must match the Prisma delegate name (lowercase) → `'product'`
- Only override methods when you need custom includes/joins/logic
- Import types from `./dto` (filter fields, request types)

---

## 8. Service

**`src/routes/product/product.service.ts`** — Xử lý nghiệp vụ theo cache-aside pattern.

```typescript
import { Injectable } from '@nestjs/common';

import { CACHE_KEYS, CACHE_TTL } from 'src/shared/foundation';
import {
  isNotFoundPrismaError,
  isUniqueConstraintPrismaError,
} from 'src/shared/foundation';
import { Filter, PaginationWithSortType } from 'src/shared/http';
import { CacheService } from 'src/shared/platform';

import { ProductRepository } from './product.repo';
import { ProductErrors } from './product.exception';
import { CreateProductRequestType, UpdateProductRequestType } from './dto';

@Injectable()
export class ProductService {
  constructor(
    private readonly productRepository: ProductRepository,
    private readonly cacheService: CacheService,
  ) {}

  /** Paginated list with filter/sort — delegates to BaseRepository */
  async getProducts({
    query,
    filters = [],
  }: {
    query: PaginationWithSortType;
    filters?: Filter[];
  }) {
    return this.productRepository.list(query, filters);
  }

  /** Fetch single product with cache-aside (MEDIUM TTL) */
  async getProductById(id: number) {
    const product = await this.cacheService.getOrSet(
      CACHE_KEYS.product.byId(id),
      () => this.productRepository.findById(id),
      CACHE_TTL.MEDIUM,
    );

    if (!product) throw ProductErrors.NotFound();

    return product;
  }

  /** Create product and invalidate list cache. Throws on duplicate name. */
  async createProduct({
    data,
    createdById,
  }: {
    data: CreateProductRequestType;
    createdById: number;
  }) {
    try {
      const product = await this.productRepository.create({
        data,
        createdById,
      });
      void this.cacheService.invalidateByPrefix(CACHE_KEYS.product.PREFIX);
      return product;
    } catch (error) {
      if (isUniqueConstraintPrismaError(error)) {
        throw ProductErrors.AlreadyExists();
      }
      throw error;
    }
  }

  /** Update product and invalidate its specific cache entry */
  async updateProduct({
    id,
    data,
    updatedById,
  }: {
    id: number;
    data: UpdateProductRequestType;
    updatedById: number;
  }) {
    try {
      const product = await this.productRepository.update({
        id,
        data,
        updatedById,
      });
      void this.cacheService.invalidate(CACHE_KEYS.product.byId(id));
      return product;
    } catch (error) {
      if (isNotFoundPrismaError(error)) throw ProductErrors.NotFound();
      if (isUniqueConstraintPrismaError(error))
        throw ProductErrors.AlreadyExists();
      throw error;
    }
  }

  /** Soft-delete product and invalidate cache */
  async deleteProduct({
    id,
    deletedById,
  }: {
    id: number;
    deletedById: number;
  }) {
    try {
      await this.productRepository.delete({ id, deletedById });
      void this.cacheService.invalidate(CACHE_KEYS.product.byId(id));
    } catch (error) {
      if (isNotFoundPrismaError(error)) throw ProductErrors.NotFound();
      throw error;
    }
  }
}
```

**Convention:**

- Class: `{Entity}Service` → `ProductService`
- Every method has a JSDoc comment describing flow
- Use cache-aside: `cacheService.getOrSet()` for reads, `invalidate*()` for writes
- Catch Prisma errors → rethrow as domain errors using `{Entity}Errors`
- `void` prefix on cache invalidation calls — fire-and-forget
- Import order: NestJS → shared (constants, helpers, pagination, services) → local (repo, exception, dto)

---

## 9. Controller

**`src/routes/product/product.controller.ts`**

```typescript
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ZodSerializerDto } from 'nestjs-zod';

import { ActiveUser, ResponseMessage } from 'src/shared/http';
import { Filter, Filters, PaginationQueryDto } from 'src/shared/http';

import { ProductService } from './product.service';
import { PRODUCT_SUCCESS } from './product.constants';
import {
  CreateProductRequestDto,
  GetProductDetailResponseDto,
  GetProductParamsDto,
  GetProductsResponseDto,
  UpdateProductRequestDto,
} from './dto';

@Controller('products')
export class ProductController {
  constructor(private readonly productService: ProductService) {}

  @Post()
  @ZodSerializerDto(GetProductDetailResponseDto)
  @ResponseMessage(PRODUCT_SUCCESS.CREATE_SUCCESS)
  createProduct(
    @Body() body: CreateProductRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.productService.createProduct({
      data: body,
      createdById: userId,
    });
  }

  @Get()
  @ZodSerializerDto(GetProductsResponseDto)
  getProducts(
    @Query() query: PaginationQueryDto,
    @Filters() filters: Filter[],
  ) {
    return this.productService.getProducts({ query, filters });
  }

  @Get(':productId')
  @ZodSerializerDto(GetProductDetailResponseDto)
  getProductById(@Param() params: GetProductParamsDto) {
    return this.productService.getProductById(params.productId);
  }

  @Patch(':productId')
  @ZodSerializerDto(GetProductDetailResponseDto)
  @ResponseMessage(PRODUCT_SUCCESS.UPDATE_SUCCESS)
  updateProduct(
    @Param() params: GetProductParamsDto,
    @Body() body: UpdateProductRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.productService.updateProduct({
      id: params.productId,
      data: body,
      updatedById: userId,
    });
  }

  @Delete(':productId')
  @ResponseMessage(PRODUCT_SUCCESS.DELETE_SUCCESS)
  deleteProduct(
    @Param() params: GetProductParamsDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.productService.deleteProduct({
      id: params.productId,
      deletedById: userId,
    });
  }
}
```

**Required decorators on every route:**

- `@ZodSerializerDto(ResponseDto)` — validates outgoing shape (required on ALL routes)
- `@ResponseMessage(SUCCESS_KEY)` — i18n success key for mutating operations (POST/PUT/PATCH/DELETE)
- `@IsPublic()` — only if route should bypass authentication
- `@RateLimit(RateLimitPresets.STRICT)` — for sensitive endpoints
- `@ActiveUser('userId')` — extracts user ID from JWT
- `@Filters()` / `@Sort()` — for paginated list endpoints

**Convention:**

- Controller path: **plural** → `@Controller('products')`
- Route params: `{entityId}` → `:productId`
- Params DTO: `Get{Entity}ParamsDto`
- Methods delegate immediately to service — no logic in controllers

---

## 10. Module

**`src/routes/product/product.module.ts`**

```typescript
import { Module } from '@nestjs/common';
import { ProductService } from './product.service';
import { ProductController } from './product.controller';
import { ProductRepository } from './product.repo';

@Module({
  providers: [ProductService, ProductRepository],
  controllers: [ProductController],
})
export class ProductModule {}
```

- No need to import `SharedModule` (it's `@Global()`)
- Export `ProductService` only if other modules need it

---

## 11. Kết nối vào AppModule

In **`src/app.module.ts`**, add the import:

```typescript
import { ProductModule } from './routes/product/product.module';

@Module({
  imports: [
    SharedModule,
    AuthModule,
    LanguageModule,
    PermissionModule,
    ProductModule,
  ],
  // ...
})
export class AppModule {}
```

---

## 12. Thông điệp i18n

Add messages to both locales:

**`i18n/en/error.json`** — add:

```json
{
  "Error.ProductNotFound": "Product not found",
  "Error.ProductAlreadyExists": "A product with this name already exists"
}
```

**`i18n/en/success.json`** — add:

```json
{
  "Success.ProductCreated": "Product created successfully",
  "Success.ProductUpdated": "Product updated successfully",
  "Success.ProductDeleted": "Product deleted successfully"
}
```

Repeat for `i18n/vi/error.json` and `i18n/vi/success.json` with Vietnamese translations.

---

## 13. Cache key và TTL

Add cache key factory to **`src/shared/foundation/constants/redis.constant.ts`**:

```typescript
export const CACHE_KEYS = {
  // ... existing keys
  product: {
    PREFIX: 'product:',
    byId: (id: number) => `product:${id}`,
    list: (query: string) => `product:list:${query}`,
  },
};
```

Use TTL presets:
| Preset | Duration | Use case |
|--------|----------|----------|
| `CACHE_TTL.SHORT` | 60s | Frequently changing data |
| `CACHE_TTL.MEDIUM` | 300s | Normal reads (default for `byId`) |
| `CACHE_TTL.LONG` | 3600s | Rarely changing data (e.g., languages) |
| `CACHE_TTL.EXTRA_LONG` | 86400s | Static references (e.g., role IDs) |

---

## 14. Tóm tắt quy ước đặt tên

| Item                  | Convention                          | Example                   |
| --------------------- | ----------------------------------- | ------------------------- |
| **Folder**            | singular, kebab-case                | `src/routes/product/`     |
| **Files**             | `{module}.{type}.ts`                | `product.service.ts`      |
| **DTO files**         | `{action}-{module}.dto.ts`          | `create-product.dto.ts`   |
| **Zod Schema**        | PascalCase + `Schema`               | `ProductSchema`           |
| **TypeScript Type**   | PascalCase + `Type`                 | `ProductType`             |
| **DTO Class**         | PascalCase + `Dto`                  | `CreateProductRequestDto` |
| **Service**           | PascalCase + `Service`              | `ProductService`          |
| **Repository**        | PascalCase + `Repository`           | `ProductRepository`       |
| **Controller**        | PascalCase + `Controller`           | `ProductController`       |
| **Module**            | PascalCase + `Module`               | `ProductModule`           |
| **Error object**      | PascalCase + `Errors`               | `ProductErrors`           |
| **Error registry**    | SCREAMING_SNAKE + `_ERROR_REGISTRY` | `PRODUCT_ERROR_REGISTRY`  |
| **Success constants** | SCREAMING_SNAKE + `_SUCCESS`        | `PRODUCT_SUCCESS`         |
| **Error code prefix** | 3-4 letter code + number            | `PROD001`                 |
| **i18n error key**    | `Error.{PascalCase}`                | `Error.ProductNotFound`   |
| **i18n success key**  | `Success.{PascalCase}`              | `Success.ProductCreated`  |
| **Cache key prefix**  | lowercase module + `:`              | `product:`                |
| **Controller path**   | plural, kebab-case                  | `@Controller('products')` |
| **Route param**       | camelCase + `Id`                    | `:productId`              |

### Thứ tự import (từ trên xuống)

1. **External packages** (`@nestjs/common`, `nestjs-zod`, `zod`, etc.)
2. **Shared modules** (`src/shared/foundation`, `src/shared/platform`, `src/shared/http`, `src/shared/data`)
3. **Local module files** (`./product.repo`, `./dto`, etc.)

Separate each group with a blank line.

---

## Checklist cho tính năng mới

- [ ] Prisma schema added + migration created
- [ ] Model file with Zod schema + types
- [ ] Route-local constants file (e.g. `product.constants.ts`) with error/success exports
- [ ] Exception file using `createErrorFactory`
- [ ] DTOs (create, update, get/response) with barrel `index.ts`
- [ ] Repository extending `BaseRepository`
- [ ] Service with cache-aside + JSDoc comments
- [ ] Controller with all required decorators
- [ ] Module file with providers + controllers
- [ ] AppModule imports updated
- [ ] i18n messages in both `en` and `vi`
- [ ] Cache keys added to `src/shared/foundation/constants/redis.constant.ts`
- [ ] Build passes (`pnpm build`)
