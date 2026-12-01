# 23 — Blog / CMS API

## Tổng quan

Tài liệu bám theo `blog.controller.ts`, `blog.service.ts`, `blog.repo.ts` và DTO hiện tại.

- API công khai chỉ trả bài `PUBLISHED` và chưa xóa mềm.
- `GET /blogs/:slug` tăng `viewCount` theo transaction.
- API quản trị áp dụng kiểm tra quyền theo author hoặc Admin trong service.

---

## 23.1 API công khai

### GET /blogs

|              |                                                    |
| ------------ | -------------------------------------------------- |
| **Xác thực** | Công khai (`@IsPublic`)                            |
| **Mô tả**    | Danh sách bài đã publish, hỗ trợ lọc theo category |

### Query params

| Trường       | Kiểu     | Mặc định | Ràng buộc     |
| ------------ | -------- | -------- | ------------- |
| `page`       | `number` | `1`      | integer >= 1  |
| `limit`      | `number` | `20`     | integer 1..50 |
| `categoryId` | `number` | -        | integer > 0   |

**HTTP 200** - `General.Ok`

> Service trả mảng bài viết; không có trường `total` trong logic hiện tại.

### GET /blogs/:slug

|              |                                                               |
| ------------ | ------------------------------------------------------------- |
| **Xác thực** | Công khai                                                     |
| **Mô tả**    | Lấy chi tiết bài publish theo slug và tăng `viewCount` thêm 1 |

**HTTP 200** - `General.Ok`

**Lỗi**

| HTTP | errorCode        | message         |
| ---- | ---------------- | --------------- |
| 404  | `BLOG_NOT_FOUND` | `Blog.NotFound` |

### GET /blog-categories

- Trả danh sách category chưa xóa mềm kèm `_count.blogs`.

**HTTP 200** - `General.Ok`

---

## 23.2 API quản trị/blog author

### GET /admin/blogs

- Trả danh sách blog chưa xóa mềm cho admin view.
- Hỗ trợ filter `categoryId`, `status`.

### POST /admin/blogs

**HTTP 201** - `Blog.Created`

Schema create:

| Trường         | Kiểu       | Bắt buộc | Ràng buộc                     |
| -------------- | ---------- | -------- | ----------------------------- |
| `slug`         | `string`   | Có       | regex `^[a-z0-9-]+$`, max 500 |
| `coverImage`   | `string`   | Không    | URL hợp lệ                    |
| `categoryId`   | `number`   | Không    | integer > 0                   |
| `tagIds`       | `number[]` | Không    | mỗi phần tử integer > 0       |
| `translations` | `array`    | Không    | mảng translation              |

Translation item:

- `languageId`: 2..10 ký tự
- `title`: 1..500 ký tự
- `content`: mảng block, mỗi block gồm:
  - `type`: `paragraph | heading | image | video | quote | code | list`
  - `data`: object JSON động

### PATCH /admin/blogs/:blogId

**HTTP 200** - `Blog.Updated`

- Chỉ author của bài hoặc Admin được cập nhật.
- Payload là partial của schema create.

### POST /admin/blogs/:blogId/publish

**HTTP 201** - `Blog.Published`

- Set `status = PUBLISHED`, `publishedAt = now`.
- Chỉ author hoặc Admin được phép.

### DELETE /admin/blogs/:blogId

**HTTP 200** - `Blog.Deleted`

- Xóa mềm bằng `deletedAt`, đồng thời set `status = ARCHIVED`.
- Chỉ author hoặc Admin được phép.

### POST /admin/blogs/:blogId/translate?targetLang=<lang>

**HTTP 201** - `Blog.Translated`

Luồng dịch:

1. Lấy bản dịch nguồn đầu tiên của blog.
2. Gọi OpenAI Chat Completions.
3. Parse JSON trả về.
4. Upsert bản dịch cho `targetLang`.

### POST /admin/blog-categories

- Payload thực tế hiện tại: `{ "name": string, "slug": string }`.
- Không có `@ResponseMessage`, nên message mặc định theo status.

---

## 23.3 Mã lỗi thường gặp

| HTTP | errorCode                          | message                          | Điều kiện                               |
| ---- | ---------------------------------- | -------------------------------- | --------------------------------------- |
| 403  | `BLOG_FORBIDDEN`                   | `Blog.Forbidden`                 | Không phải author/Admin                 |
| 404  | `BLOG_NOT_FOUND`                   | `Blog.NotFound`                  | Không tìm thấy blog                     |
| 404  | `BLOG_NO_TRANSLATION_FOUND`        | `Blog.NoTranslationFound`        | Blog không có translation nguồn để dịch |
| 502  | `BLOG_TRANSLATION_FAILED`          | `Blog.TranslationFailed`         | Lỗi gọi OpenAI/không có API key         |
| 502  | `BLOG_INVALID_TRANSLATION_PAYLOAD` | `Blog.InvalidTranslationPayload` | OpenAI trả payload không parse được     |
| 422  | `VALIDATION_ERROR`                 | `Validation.Failed`              | Sai schema DTO                          |
