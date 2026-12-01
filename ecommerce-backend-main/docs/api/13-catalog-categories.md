# API Danh mục — Danh mục sản phẩm (Categories)

Quản lý danh mục sản phẩm theo cấu trúc cây phân cấp (Parent → Children).

---

## 13.1 Lấy danh sách danh mục

|              |                                    |
| ------------ | ---------------------------------- |
| **Đường dẫn API** | `GET /categories`                  |
| **Xác thực** | Công khai                          |
| **Mô tả**    | Lấy danh sách phẳng các danh mục, có phân trang và lọc. |

**Query Parameters**: Xem [Phân trang & Lọc](00-overview.md#phân-trang-pagination)

**Trường lọc được phép**: `name`, `parentCategoryId`, `createdAt`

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
        "name": "Thời trang nam",
        "logo": "https://cdn.example.com/fashion.png",
        "parentCategoryId": null,
        "parentCategory": null,
        "childrenCategories": [
          { "id": 2, "name": "Áo thun", "logo": null, "parentCategoryId": 1 }
        ],
        "categoryTranslations": [
          { "languageId": "vi", "title": "Thời trang nam", "description": "..." }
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

## 13.2 Lấy cây danh mục

|              |                          |
| ------------ | ------------------------ |
| **Đường dẫn API** | `GET /categories/tree`   |
| **Xác thực** | Công khai                |
| **Mô tả**    | Lấy cây danh mục phân cấp đầy đủ (tối đa 3 cấp). Kết quả được cache 30 phút. |

**Phản hồi** `200 OK`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "General.Ok",
  "data": [
    {
      "id": 1,
      "name": "Thời trang",
      "logo": null,
      "parentCategoryId": null,
      "childrenCategories": [
        {
          "id": 2,
          "name": "Thời trang nam",
          "logo": null,
          "parentCategoryId": 1,
          "childrenCategories": [
            { "id": 4, "name": "Áo thun", "logo": null, "parentCategoryId": 2 }
          ]
        },
        {
          "id": 3,
          "name": "Thời trang nữ",
          "logo": null,
          "parentCategoryId": 1,
          "childrenCategories": []
        }
      ]
    }
  ]
}
```

---

## 13.3 Lấy chi tiết danh mục

|              |                                     |
| ------------ | ----------------------------------- |
| **Đường dẫn API** | `GET /categories/:categoryId`       |
| **Xác thực** | Công khai                           |
| **Mô tả**    | Lấy chi tiết một danh mục kèm danh mục cha và con. |

**Phản hồi** `200 OK` — tương tự cấu trúc danh sách (1 phần tử).

**Mã lỗi**

| Mã lỗi                       | Status | Mô tả |
| ---------------------------- | ------ | ----- |
| `CATALOG_CATEGORY_NOT_FOUND` | 404    | Không tìm thấy danh mục |

---

## 13.4 Tạo danh mục

|              |                          |
| ------------ | ------------------------ |
| **Đường dẫn API** | `POST /categories`       |
| **Xác thực** | Bearer Token             |
| **Mô tả**    | Tạo danh mục mới. Có thể thuộc về danh mục cha. |

**Nội dung yêu cầu**

| Trường             | Kiểu     | Bắt buộc | Mô tả                          |
| ------------------ | -------- | -------- | ------------------------------ |
| `name`             | `string` | Có       | Tên danh mục                   |
| `logo`             | `string` | Không    | URL ảnh logo                   |
| `parentCategoryId` | `number` | Không    | ID danh mục cha (null = gốc)   |
| `translations`     | `array`  | Có       | Danh sách bản dịch (≥1)         |

```json
// Request
{
  "name": "Áo thun",
  "logo": null,
  "parentCategoryId": 1,
  "translations": [
    { "languageId": "vi", "title": "Áo thun", "description": "Các loại áo thun" },
    { "languageId": "en", "title": "T-Shirts", "description": "All types of t-shirts" }
  ]
}
```

**Phản hồi** `201 Created` — `Catalog.CategoryCreated`

```json
{
  "success": true,
  "statusCode": 201,
  "message": "Catalog.CategoryCreated",
  "data": {
    "id": 5,
    "name": "Áo thun",
    "logo": null,
    "parentCategoryId": 1
  }
}
```

**Mã lỗi**

| Mã lỗi                       | Status | Mô tả |
| ---------------------------- | ------ | ----- |
| `CATALOG_CATEGORY_NOT_FOUND` | 404    | Danh mục cha không tồn tại |

---

## 13.5 Cập nhật danh mục

|              |                                  |
| ------------ | -------------------------------- |
| **Đường dẫn API** | `PATCH /categories/:categoryId`  |
| **Xác thực** | Bearer Token                     |
| **Mô tả**    | Cập nhật danh mục. Không thể đặt chính nó làm danh mục cha. |

**Nội dung yêu cầu** *(tất cả tùy chọn)*

| Trường             | Kiểu     | Mô tả                        |
| ------------------ | -------- | ---------------------------- |
| `name`             | `string` | Tên mới                      |
| `logo`             | `string` | URL logo mới                 |
| `parentCategoryId` | `number` | ID danh mục cha mới          |
| `translations`     | `array`  | Bản dịch mới (thay thế toàn bộ) |

**Phản hồi** `200 OK` — `Catalog.CategoryUpdated`

**Mã lỗi**

| Mã lỗi                          | Status | Mô tả                        |
| ------------------------------- | ------ | ---------------------------- |
| `CATALOG_CATEGORY_NOT_FOUND`    | 404    | Danh mục không tồn tại        |
| `CATALOG_CATEGORY_SELF_PARENT`  | 422    | Không thể đặt chính nó làm cha |

---

## 13.6 Xóa danh mục

|              |                                  |
| ------------ | -------------------------------- |
| **Đường dẫn API** | `DELETE /categories/:categoryId` |
| **Xác thực** | Bearer Token                     |
| **Mô tả**    | Xóa mềm danh mục. Các danh mục con sẽ được tách ra (parentCategoryId = null). |

**Phản hồi** `200 OK` — `Catalog.CategoryDeleted`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Catalog.CategoryDeleted"
}
```

---

## Bảng mã lỗi Categories

| Mã lỗi                          | Status | Message Key                    | Mô tả                          |
| ------------------------------- | ------ | ------------------------------ | ------------------------------ |
| `CATALOG_CATEGORY_NOT_FOUND`    | 404    | `Catalog.CategoryNotFound`     | Không tìm thấy danh mục         |
| `CATALOG_CATEGORY_SELF_PARENT`  | 422    | `Catalog.CategorySelfParent`   | Không thể là danh mục cha của chính nó |
| `CATALOG_CATEGORY_BATCH_NOT_FOUND` | 404 | `Catalog.CategoryBatchNotFound`| Một hoặc nhiều danh mục không tồn tại |
