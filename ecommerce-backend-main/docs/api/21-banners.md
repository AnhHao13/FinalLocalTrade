# 21 — Banner API

## Tổng quan

Tài liệu bám theo `banner.controller.ts`, `banner.service.ts`, `banner.repo.ts` và DTO hiện tại.

- API công khai chỉ trả banner đang hoạt động theo thời gian (`startAt/endAt`) và `isActive = true`.
- API quản trị thao tác trên banner chưa bị xóa mềm (`deletedAt = null`).

---

## API công khai

### GET /banners

|              |                                                          |
| ------------ | -------------------------------------------------------- |
| **Xác thực** | Công khai (`@IsPublic`)                                  |
| **Mô tả**    | Lấy danh sách banner active, có thể lọc theo `placement` |

### Query params

| Trường      | Kiểu | Bắt buộc | Mô tả                                                                          |
| ----------- | ---- | -------- | ------------------------------------------------------------------------------ |
| `placement` | enum | Không    | `HOME_HERO`, `HOME_SECONDARY`, `CATEGORY_TOP`, `PRODUCT_SIDEBAR`, `FLASH_SALE` |

### Phản hồi thành công

**HTTP 200** - `General.Ok`

> `data` là mảng banner (không phải object `items/total`).

```json
{
  "success": true,
  "statusCode": 200,
  "message": "General.Ok",
  "data": [
    {
      "id": 1,
      "title": "Flash Sale",
      "imageUrl": "https://cdn.example.com/banner.jpg",
      "linkUrl": "https://shop.example.com/flash-sale",
      "placement": "HOME_HERO",
      "displayOrder": 0,
      "isActive": true,
      "startAt": null,
      "endAt": null,
      "createdAt": "2026-03-20T10:00:00.000Z",
      "updatedAt": "2026-03-20T10:00:00.000Z"
    }
  ]
}
```

---

## API quản trị

> Yêu cầu Bearer token hợp lệ và quyền truy cập route quản trị.

### GET /admin/banners

- Trả tất cả banner chưa xóa mềm (`deletedAt = null`), bao gồm cả `isActive = false`.
- Hỗ trợ query `placement` giống API công khai.

**HTTP 200** - `General.Ok`

### POST /admin/banners

**HTTP 201** - `Banner.Created`

Schema tạo mới:

| Trường         | Kiểu      | Bắt buộc | Ràng buộc           |
| -------------- | --------- | -------- | ------------------- |
| `title`        | `string`  | Có       | min 1, max 255      |
| `imageUrl`     | `string`  | Có       | URL hợp lệ          |
| `linkUrl`      | `string`  | Không    | URL hợp lệ          |
| `placement`    | enum      | Không    | default `HOME_HERO` |
| `displayOrder` | `number`  | Không    | integer, default 0  |
| `isActive`     | `boolean` | Không    | default true        |
| `startAt`      | `string`  | Không    | ISO datetime        |
| `endAt`        | `string`  | Không    | ISO datetime        |

### PATCH /admin/banners/:bannerId

**HTTP 200** - `Banner.Updated`

- `bannerId`: số nguyên dương.
- Payload là partial của schema create.

### DELETE /admin/banners/:bannerId

**HTTP 200** - `Banner.Deleted`

- Xóa mềm bằng cách set `deletedAt`.

### Mã lỗi thường gặp

| HTTP | errorCode              | message                | Điều kiện                                |
| ---- | ---------------------- | ---------------------- | ---------------------------------------- |
| 401  | `GENERAL_UNAUTHORIZED` | `General.Unauthorized` | Thiếu/sai token                          |
| 403  | `GENERAL_FORBIDDEN`    | `General.Forbidden`    | Không có quyền                           |
| 404  | `BANNER_NOT_FOUND`     | `Banner.NotFound`      | `bannerId` không tồn tại hoặc đã xóa mềm |
| 422  | `VALIDATION_ERROR`     | `Validation.Failed`    | Sai schema Zod                           |
