# API Danh mục — Thương hiệu (Brands)

Quản lý thương hiệu sản phẩm. Tất cả endpoint yêu cầu Bearer Token (trừ khi có ghi chú Public).

---

## 12.1 Lấy danh sách thương hiệu

|              |                                     |
| ------------ | ----------------------------------- |
| **Đường dẫn API** | `GET /brands`                       |
| **Xác thực** | Bearer Token                        |
| **Mô tả**    | Lấy danh sách thương hiệu có phân trang, hỗ trợ lọc và sắp xếp. |

**Query Parameters**: Xem [Phân trang & Lọc](00-overview.md#phân-trang-pagination)

**Trường lọc được phép**: `name`, `createdAt`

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
        "name": "Nike",
        "logo": "https://cdn.example.com/nike-logo.png",
        "createdAt": "2026-01-01T00:00:00.000Z",
        "updatedAt": "2026-01-01T00:00:00.000Z",
        "brandTranslations": [
          {
            "id": 1,
            "brandId": 1,
            "languageId": "vi",
            "name": "Nike",
            "description": "Thương hiệu thể thao hàng đầu thế giới"
          }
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

## 12.2 Lấy chi tiết thương hiệu

|              |                          |
| ------------ | ------------------------ |
| **Đường dẫn API** | `GET /brands/:brandId`   |
| **Xác thực** | Bearer Token             |
| **Mô tả**    | Lấy thông tin chi tiết một thương hiệu theo ID. |

**Path Parameters**

| Tham số   | Kiểu     | Mô tả        |
| --------- | -------- | ------------ |
| `brandId` | `number` | ID thương hiệu |

**Phản hồi** `200 OK`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "General.Ok",
  "data": {
    "id": 1,
    "name": "Nike",
    "logo": "https://cdn.example.com/nike-logo.png",
    "createdAt": "2026-01-01T00:00:00.000Z",
    "updatedAt": "2026-01-01T00:00:00.000Z",
    "brandTranslations": [
      {
        "languageId": "vi",
        "name": "Nike",
        "description": "Thương hiệu thể thao hàng đầu thế giới"
      },
      {
        "languageId": "en",
        "name": "Nike",
        "description": "World's leading sports brand"
      }
    ]
  }
}
```

**Mã lỗi**

| Mã lỗi                 | Status | Mô tả                |
| ---------------------- | ------ | -------------------- |
| `CATALOG_BRAND_NOT_FOUND` | 404 | Không tìm thấy thương hiệu |

---

## 12.3 Tạo thương hiệu

|              |                           |
| ------------ | ------------------------- |
| **Đường dẫn API** | `POST /brands`            |
| **Xác thực** | Bearer Token              |
| **Mô tả**    | Tạo thương hiệu mới kèm bản dịch. |

**Nội dung yêu cầu**

| Trường         | Kiểu     | Bắt buộc | Mô tả                  |
| -------------- | -------- | -------- | ---------------------- |
| `name`         | `string` | Có       | Tên thương hiệu        |
| `logo`         | `string` | Không    | URL ảnh logo           |
| `translations` | `array`  | Có       | Danh sách bản dịch (≥1) |

**Cấu trúc `translations[i]`**

| Trường        | Kiểu     | Bắt buộc | Mô tả                       |
| ------------- | -------- | -------- | --------------------------- |
| `languageId`  | `string` | Có       | ID ngôn ngữ (vd: `"vi"`, `"en"`) |
| `name`        | `string` | Có       | Tên theo ngôn ngữ           |
| `description` | `string` | Không    | Mô tả theo ngôn ngữ         |

```json
// Request
{
  "name": "Nike",
  "logo": "https://cdn.example.com/nike-logo.png",
  "translations": [
    { "languageId": "vi", "name": "Nike", "description": "Thương hiệu thể thao" },
    { "languageId": "en", "name": "Nike", "description": "Sports brand" }
  ]
}
```

**Phản hồi** `201 Created` — `Catalog.BrandCreated`

```json
{
  "success": true,
  "statusCode": 201,
  "message": "Catalog.BrandCreated",
  "data": {
    "id": 2,
    "name": "Nike",
    "logo": "https://cdn.example.com/nike-logo.png",
    "brandTranslations": [
      { "languageId": "vi", "name": "Nike", "description": "Thương hiệu thể thao" }
    ]
  }
}
```

---

## 12.4 Cập nhật thương hiệu

|              |                              |
| ------------ | ---------------------------- |
| **Đường dẫn API** | `PATCH /brands/:brandId`     |
| **Xác thực** | Bearer Token                 |
| **Mô tả**    | Cập nhật thông tin thương hiệu. Nếu `translations` được cung cấp, toàn bộ bản dịch cũ sẽ bị thay thế (soft-delete + tạo mới). |

**Nội dung yêu cầu** *(tất cả trường đều tùy chọn)*

| Trường         | Kiểu     | Mô tả                |
| -------------- | -------- | -------------------- |
| `name`         | `string` | Tên mới              |
| `logo`         | `string` | URL logo mới         |
| `translations` | `array`  | Danh sách bản dịch mới |

```json
// Request
{
  "name": "Nike International",
  "translations": [
    { "languageId": "vi", "name": "Nike Quốc Tế" }
  ]
}
```

**Phản hồi** `200 OK` — `Catalog.BrandUpdated`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Catalog.BrandUpdated",
  "data": {
    "id": 1,
    "name": "Nike International",
    "brandTranslations": [
      { "languageId": "vi", "name": "Nike Quốc Tế" }
    ]
  }
}
```

**Mã lỗi**

| Mã lỗi                    | Status | Mô tả                |
| ------------------------- | ------ | -------------------- |
| `CATALOG_BRAND_NOT_FOUND` | 404    | Không tìm thấy thương hiệu |

---

## 12.5 Xóa thương hiệu

|              |                              |
| ------------ | ---------------------------- |
| **Đường dẫn API** | `DELETE /brands/:brandId`    |
| **Xác thực** | Bearer Token                 |
| **Mô tả**    | Xóa mềm thương hiệu và toàn bộ bản dịch liên quan. |

**Phản hồi** `200 OK` — `Catalog.BrandDeleted`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Catalog.BrandDeleted"
}
```

**Mã lỗi**

| Mã lỗi                    | Status | Mô tả |
| ------------------------- | ------ | ----- |
| `CATALOG_BRAND_NOT_FOUND` | 404    | Không tìm thấy thương hiệu |

---

## Bảng mã lỗi Brands

| Mã lỗi                    | Status | Message Key             | Mô tả                |
| ------------------------- | ------ | ----------------------- | -------------------- |
| `CATALOG_BRAND_NOT_FOUND` | 404    | `Catalog.BrandNotFound` | Không tìm thấy thương hiệu |
