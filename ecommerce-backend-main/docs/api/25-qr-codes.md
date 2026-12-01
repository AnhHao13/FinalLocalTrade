# 25 — QR Code API

## Tổng quan

Module tạo và giải mã QR code đa mục đích: định danh sản phẩm (SKU), người dùng, cửa hàng, hoặc chấm công. Mỗi QR có TTL (time-to-live) tùy loại.

**Base URL:** `/api/qr`

---

## Danh sách API

### POST /qr

Tạo QR code mới. **Yêu cầu đăng nhập.**

**Nội dung yêu cầu:**

````json
{
  "type": "PRODUCT_SKU",
  "referenceId": 42,
  # 25 — QR Codes API

  ## Tổng quan

  Tài liệu bám theo `qr.controller.ts`, `qr.service.ts`, `qr.repo.ts`, `qr.dto.ts`.

  **Base path:** `/api/qr`

  ---

  ## 25.1 Tạo QR code

  ### POST /qr

  |                |                                      |
  | -------------- | ------------------------------------ |
  | **Xác thực**   | Bearer Token                         |
  | **Mô tả**      | Tạo QR cho entity hoặc trả QR active sẵn có |

  ### Nội dung yêu cầu

  | Trường        | Kiểu                | Bắt buộc | Ràng buộc |
  | ------------- | ------------------- | -------- | --------- |
  | `type`        | enum                | Có       | `PRODUCT_SKU`, `USER_IDENTITY`, `SHOP`, `ATTENDANCE` |
  | `referenceId` | `string | number`   | Có       | không rỗng |
  | `expiresAt`   | `string`            | Không    | ISO datetime |

  ### Hành vi service

  - Nếu đã có QR active cùng `type + referenceId` và chưa hết hạn thì trả về bản ghi cũ.
  - Nếu chưa có, tạo mã theo pattern: `TYPE-referenceId-RANDOM_HEX`.

  **HTTP 201** - `General.Created`

  ---

  ## 25.2 Resolve QR code (public)

  ### GET /qr/:code

  |                |                                      |
  | -------------- | ------------------------------------ |
  | **Xác thực**   | Public (`@IsPublic`)                |
  | **Mô tả**      | Giải mã QR, trả entity theo `type`  |

  ### Kết quả theo từng type

  - `PRODUCT_SKU`: trả SKU (include product + productTranslations)
  - `USER_IDENTITY`: trả user (id, name, email, avatar, status)
  - `SHOP`: trả shop
  - `ATTENDANCE`: trả shop tối giản + `action: CLOCK_IN`

  **HTTP 200** - `General.Ok`

  Ví dụ response type ATTENDANCE:

  ```json
  {
    "success": true,
    "statusCode": 200,
    "message": "General.Ok",
    "data": {
      "type": "ATTENDANCE",
      "referenceId": 3,
      "entity": {
        "id": 3,
        "name": "Shop Quận 1",
        "userId": 12
      },
      "action": "CLOCK_IN"
    }
  }
````

### Lỗi thường gặp

| HTTP | errorCode      | message       |
| ---- | -------------- | ------------- |
| 404  | `QR_NOT_FOUND` | `QR.NotFound` |

`QR_NOT_FOUND` áp dụng khi code không tồn tại, đã bị deactivate, hoặc đã hết hạn.

---

## 25.3 Deactivate QR

### DELETE /qr/:code

|              |                           |
| ------------ | ------------------------- |
| **Xác thực** | Bearer Token              |
| **Mô tả**    | Đánh dấu `isActive=false` |

**HTTP 200** - `General.Ok`

Response `data` là kết quả `updateMany` của Prisma:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "General.Ok",
  "data": {
    "count": 1
  }
}
```

{
"success": true,
"statusCode": 200,
"message": "QR.Deactivated",
"data": { "code": "QR-a1b2c3d4e5f6", "isActive": false }
}

```

```
