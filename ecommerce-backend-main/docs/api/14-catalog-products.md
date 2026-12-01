# API Danh mục — Sản phẩm (Products)

Quản lý sản phẩm và SKU. Hỗ trợ endpoint công khai (storefront) và endpoint admin.

---

## 14.1 Lấy danh sách sản phẩm (Quản trị)

|              |                                   |
| ------------ | --------------------------------- |
| **Đường dẫn API** | `GET /products`                   |
| **Xác thực** | Bearer Token                      |
| **Mô tả**    | Lấy tất cả sản phẩm kể cả chưa publish (dành cho quản trị viên). |

**Trường lọc được phép**: `name`, `brandId`, `publishedAt`, `createdAt`

**Phản hồi** `200 OK`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "General.Ok",
  "data": {
    "items": [
      {
        "id": 1,
        "name": "Áo Thun Nike",
        "slug": "ao-thun-nike-1",
        "basePrice": 500000,
        "virtualPrice": 600000,
        "publishedAt": "2026-01-15T00:00:00.000Z",
        "brand": { "id": 1, "name": "Nike", "logo": "..." },
        "categories": [{ "id": 2, "name": "Áo thun", "logo": null, "parentCategoryId": 1 }],
        "images": ["https://cdn.example.com/img1.jpg"],
        "variants": [{ "name": "Màu sắc", "options": ["Đỏ", "Xanh"] }],
        "skus": [
          {
            "id": 1,
            "value": "ao-thun-nike-1-01",
            "price": 500000,
            "stock": 100,
            "image": "https://cdn.example.com/sku1.jpg",
            "barcode": "8934567890123"
          }
        ],
        "productTranslations": [
          { "languageId": "vi", "name": "Áo Thun Nike", "description": "..." }
        ]
      }
    ],
    "totalItems": 1,
    "page": 1,
    "size": 10,
    "totalPages": 1,
    "hasMore": false
  }
}
```

---

## 14.2 Lấy danh sách sản phẩm (Công khai / Storefront)

|              |                          |
| ------------ | ------------------------ |
| **Đường dẫn API** | `GET /products/public`   |
| **Xác thực** | Công khai                |
| **Mô tả**    | Lấy chỉ các sản phẩm đã publish (`publishedAt IS NOT NULL`). |

Response tương tự 14.1 nhưng chỉ gồm sản phẩm đã được publish.

---

## 14.3 Lấy chi tiết sản phẩm (Quản trị)

|              |                              |
| ------------ | ---------------------------- |
| **Đường dẫn API** | `GET /products/:productId`   |
| **Xác thực** | Bearer Token                 |
| **Mô tả**    | Lấy chi tiết một sản phẩm bất kỳ (kể cả chưa publish). |

**Mã lỗi**

| Mã lỗi                   | Status | Mô tả |
| ------------------------ | ------ | ----- |
| `CATALOG_PRODUCT_NOT_FOUND` | 404 | Không tìm thấy sản phẩm |

---

## 14.4 Lấy chi tiết sản phẩm (Công khai)

|              |                                       |
| ------------ | ------------------------------------- |
| **Đường dẫn API** | `GET /products/public/:productId`     |
| **Xác thực** | Công khai                             |
| **Mô tả**    | Lấy chi tiết sản phẩm đã publish. Sản phẩm chưa publish sẽ trả 404. |

---

## 14.5 Tạo sản phẩm

|              |                          |
| ------------ | ------------------------ |
| **Đường dẫn API** | `POST /products`         |
| **Xác thực** | Bearer Token             |
| **Mô tả**    | Tạo sản phẩm mới kèm SKU và bản dịch. Slug tự động tạo từ tên nếu không cung cấp. |

**Nội dung yêu cầu**

| Trường           | Kiểu       | Bắt buộc | Mô tả                                   |
| ---------------- | ---------- | -------- | --------------------------------------- |
| `name`           | `string`   | Có       | Tên sản phẩm                            |
| `slug`           | `string`   | Không    | Slug URL (tự động tạo nếu bỏ trống)      |
| `brandId`        | `number`   | Có       | ID thương hiệu                          |
| `categoryIds`    | `number[]` | Có       | Mảng ID danh mục (≥1)                   |
| `basePrice`      | `number`   | Có       | Giá gốc (đơn vị: VNĐ)                  |
| `virtualPrice`   | `number`   | Không    | Giá hiển thị (gạch ngang)               |
| `images`         | `string[]` | Không    | URL ảnh sản phẩm                        |
| `variants`       | `array`    | Không    | Định nghĩa biến thể (màu, size...)      |
| `translations`   | `array`    | Có       | Bản dịch (≥1)                           |
| `skus`           | `array`    | Có       | Danh sách SKU (≥1)                      |

**Cấu trúc `skus[i]`**

| Trường    | Kiểu     | Bắt buộc | Mô tả                            |
| --------- | -------- | -------- | -------------------------------- |
| `value`   | `string` | Không    | Mã SKU (tự tạo nếu bỏ trống)     |
| `price`   | `number` | Có       | Giá SKU                          |
| `stock`   | `number` | Có       | Số lượng tồn kho                 |
| `image`   | `string` | Không    | URL ảnh SKU                      |
| `barcode` | `string` | Không    | Barcode / EAN                    |

```json
// Request
{
  "name": "Áo Thun Nike Basic",
  "brandId": 1,
  "categoryIds": [2],
  "basePrice": 450000,
  "virtualPrice": 550000,
  "images": ["https://cdn.example.com/nike-basic.jpg"],
  "variants": [
    { "name": "Màu sắc", "options": ["Đỏ", "Xanh", "Trắng"] },
    { "name": "Size", "options": ["S", "M", "L", "XL"] }
  ],
  "translations": [
    { "languageId": "vi", "name": "Áo Thun Nike Basic", "description": "Áo thun cotton 100%" },
    { "languageId": "en", "name": "Nike Basic T-Shirt", "description": "100% cotton t-shirt" }
  ],
  "skus": [
    { "price": 450000, "stock": 50, "barcode": "8934567890001" },
    { "price": 450000, "stock": 30, "barcode": "8934567890002" }
  ]
}
```

**Phản hồi** `201 Created` — `Catalog.ProductCreated`

```json
{
  "success": true,
  "statusCode": 201,
  "message": "Catalog.ProductCreated",
  "data": {
    "id": 5,
    "name": "Áo Thun Nike Basic",
    "slug": "ao-thun-nike-basic-5",
    "basePrice": 450000,
    "publishedAt": null,
    "skus": [
      { "id": 10, "value": "ao-thun-nike-basic-5-01", "price": 450000, "stock": 50 },
      { "id": 11, "value": "ao-thun-nike-basic-5-02", "price": 450000, "stock": 30 }
    ]
  }
}
```

**Mã lỗi**

| Mã lỗi                          | Status | Mô tả |
| ------------------------------- | ------ | ----- |
| `CATALOG_BRAND_NOT_FOUND`       | 404    | Thương hiệu không tồn tại |
| `CATALOG_CATEGORY_BATCH_NOT_FOUND` | 404 | Một hoặc nhiều danh mục không tồn tại |
| `CATALOG_PRODUCT_SLUG_CONFLICT` | 409    | Slug đã tồn tại |

---

## 14.6 Cập nhật sản phẩm

|              |                                   |
| ------------ | --------------------------------- |
| **Đường dẫn API** | `PATCH /products/:productId`      |
| **Xác thực** | Bearer Token                      |
| **Mô tả**    | Cập nhật sản phẩm. SKU được xử lý thông minh: SKU có `id` = update, SKU không có `id` = tạo mới, SKU cũ không còn trong request = xóa mềm. |

**Nội dung yêu cầu** *(tất cả tùy chọn)*

| Trường         | Kiểu       | Mô tả                        |
| -------------- | ---------- | ---------------------------- |
| `name`         | `string`   | Tên mới                      |
| `slug`         | `string`   | Slug mới                     |
| `brandId`      | `number`   | Thương hiệu mới              |
| `categoryIds`  | `number[]` | Danh mục mới (thay thế toàn bộ) |
| `basePrice`    | `number`   | Giá gốc mới                  |
| `virtualPrice` | `number`   | Giá hiển thị mới             |
| `images`       | `string[]` | Danh sách ảnh mới            |
| `translations` | `array`    | Bản dịch mới (thay thế toàn bộ) |
| `skus`         | `array`    | SKU mới (merge logic)         |

**Cấu trúc `skus[i]` khi cập nhật**

| Trường    | Kiểu     | Mô tả                                              |
| --------- | -------- | -------------------------------------------------- |
| `id`      | `number` | ID SKU hiện có (bỏ trống = tạo mới)                |
| `value`   | `string` | Mã SKU                                             |
| `price`   | `number` | Giá SKU                                            |
| `stock`   | `number` | Tồn kho                                            |

---

## 14.7 Publish sản phẩm

|              |                                          |
| ------------ | ---------------------------------------- |
| **Đường dẫn API** | `POST /products/:productId/publish`      |
| **Xác thực** | Bearer Token                             |
| **Mô tả**    | Đánh dấu sản phẩm là đã publish — hiển thị trên storefront. Đặt `publishedAt = now()`. |

**Phản hồi** `200 OK` — `Catalog.ProductPublished`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Catalog.ProductPublished",
  "data": {
    "id": 5,
    "publishedAt": "2026-03-19T12:00:00.000Z"
  }
}
```

---

## 14.8 Unpublish sản phẩm

|              |                                            |
| ------------ | ------------------------------------------ |
| **Đường dẫn API** | `POST /products/:productId/unpublish`      |
| **Xác thực** | Bearer Token                               |
| **Mô tả**    | Ẩn sản phẩm khỏi storefront. Đặt `publishedAt = null`. |

**Phản hồi** `200 OK` — `Catalog.ProductUnpublished`

---

## 14.9 Xóa sản phẩm

|              |                                  |
| ------------ | -------------------------------- |
| **Đường dẫn API** | `DELETE /products/:productId`    |
| **Xác thực** | Bearer Token                     |
| **Mô tả**    | Xóa mềm sản phẩm và tất cả SKU, bản dịch liên quan. |

**Phản hồi** `200 OK` — `Catalog.ProductDeleted`

---

## Bảng mã lỗi Products

| Mã lỗi                             | Status | Message Key                      | Mô tả |
| ---------------------------------- | ------ | -------------------------------- | ----- |
| `CATALOG_PRODUCT_NOT_FOUND`        | 404    | `Catalog.ProductNotFound`        | Không tìm thấy sản phẩm |
| `CATALOG_PRODUCT_SLUG_CONFLICT`    | 409    | `Catalog.ProductSlugConflict`    | Slug đã được sử dụng |
| `CATALOG_BRAND_NOT_FOUND`          | 404    | `Catalog.BrandNotFound`          | Thương hiệu không tồn tại |
| `CATALOG_CATEGORY_BATCH_NOT_FOUND` | 404    | `Catalog.CategoryBatchNotFound`  | Một hoặc nhiều danh mục không tồn tại |
