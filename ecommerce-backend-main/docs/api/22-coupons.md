# 22 — Coupon API

## Tổng quan

Tài liệu bám theo `coupon.controller.ts`, `coupon.service.ts`, `coupon.repo.ts` và DTO hiện tại.

---

## 22.1 Kiểm tra coupon trước khi áp dụng

### POST /coupons/validate

|              |                                                  |
| ------------ | ------------------------------------------------ |
| **Xác thực** | Bearer Token bắt buộc                            |
| **Mô tả**    | Validate coupon và trả về số tiền giảm tương ứng |

### Nội dung yêu cầu

| Trường        | Kiểu     | Bắt buộc | Ràng buộc |
| ------------- | -------- | -------- | --------- |
| `code`        | `string` | Có       | min 1     |
| `orderAmount` | `number` | Có       | > 0       |

```json
{
  "code": "SALE50",
  "orderAmount": 500000
}
```

### Phản hồi thành công

**HTTP 200** - `General.Ok`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "General.Ok",
  "data": {
    "coupon": {
      "id": 1,
      "code": "SALE50",
      "type": "PERCENTAGE",
      "value": 10,
      "maxDiscount": 100000
    },
    "discountAmount": 50000
  }
}
```

### Luật kiểm tra trong service

1. Coupon phải tồn tại và `status = ACTIVE`.
2. Nếu `startAt > now` -> `Coupon.NotStarted`.
3. Nếu `endAt < now` -> `Coupon.Expired`.
4. `orderAmount >= minOrderAmount`.
5. Nếu có `usageLimit`, `usageCount` không vượt giới hạn.
6. Theo user hiện tại: không vượt `perUserLimit`.

### Mã lỗi thường gặp

| HTTP | errorCode              | message                   |
| ---- | ---------------------- | ------------------------- |
| 400  | `COUPON_NOT_STARTED`   | `Coupon.NotStarted`       |
| 400  | `COUPON_EXPIRED`       | `Coupon.Expired`          |
| 400  | `COUPON_MIN_ORDER`     | `Coupon.MinOrderNotMet`   |
| 400  | `COUPON_LIMIT_REACHED` | `Coupon.LimitReached`     |
| 400  | `COUPON_USER_LIMIT`    | `Coupon.UserLimitReached` |
| 401  | `GENERAL_UNAUTHORIZED` | `General.Unauthorized`    |
| 404  | `COUPON_NOT_FOUND`     | `Coupon.NotFound`         |

---

## 22.2 API quản trị coupon

### GET /admin/coupons

- Trả danh sách coupon chưa xóa mềm (`deletedAt = null`).
- Sắp xếp `createdAt desc`.

**HTTP 200** - `General.Ok`

> `data` là mảng coupon, không có wrapper `items/total` trong service hiện tại.

### POST /admin/coupons

**HTTP 201** - `Coupon.Created`

Schema create:

| Trường           | Kiểu     | Bắt buộc | Ràng buộc                                     |
| ---------------- | -------- | -------- | --------------------------------------------- |
| `code`           | `string` | Có       | min 3, max 50, tự uppercase                   |
| `type`           | enum     | Có       | `PERCENTAGE`, `FIXED_AMOUNT`, `FREE_SHIPPING` |
| `value`          | `number` | Có       | > 0                                           |
| `minOrderAmount` | `number` | Không    | >= 0                                          |
| `maxDiscount`    | `number` | Không    | > 0                                           |
| `usageLimit`     | `number` | Không    | integer, > 0                                  |
| `perUserLimit`   | `number` | Không    | integer, >= 1, default 1                      |
| `description`    | `string` | Không    | max 500                                       |
| `startAt`        | `string` | Không    | ISO datetime                                  |
| `endAt`          | `string` | Không    | ISO datetime                                  |

### PATCH /admin/coupons/:couponId

**HTTP 200** - `Coupon.Updated`

- `couponId` là số nguyên dương.
- Payload partial của create schema.
- `code` nếu có sẽ được upper-case trước khi lưu.

### DELETE /admin/coupons/:couponId

**HTTP 200** - `Coupon.Deleted`

- Xóa mềm bằng `deletedAt`.

### Lỗi quản trị thường gặp

| HTTP | errorCode              | message                |
| ---- | ---------------------- | ---------------------- |
| 401  | `GENERAL_UNAUTHORIZED` | `General.Unauthorized` |
| 403  | `GENERAL_FORBIDDEN`    | `General.Forbidden`    |
| 404  | `COUPON_NOT_FOUND`     | `Coupon.NotFound`      |
| 422  | `VALIDATION_ERROR`     | `Validation.Failed`    |
