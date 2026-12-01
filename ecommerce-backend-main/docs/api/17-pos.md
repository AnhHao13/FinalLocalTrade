# API POS — Bán hàng tại quầy (Point of Sale)

Quản lý tab bán hàng trực tiếp tại cửa hàng. Tất cả endpoint yêu cầu Bearer Token (dành cho Seller).

---

## 17.1 Lấy danh sách tab đang mở

|              |                           |
| ------------ | ------------------------- |
| **Đường dẫn API** | `GET /pos/tabs`           |
| **Xác thực** | Bearer Token (Seller)     |
| **Mô tả**    | Lấy tất cả tab đang ở trạng thái `OPEN` của người bán hiện tại. |

**Phản hồi** `200 OK`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "General.Ok",
  "data": [
    {
      "id": 1,
      "name": "Bàn 5",
      "status": "OPEN",
      "shopId": 1,
      "customerId": null,
      "note": "",
      "createdAt": "2026-03-19T08:00:00.000Z",
      "items": [
        {
          "id": 1,
          "tabId": 1,
          "skuId": 10,
          "quantity": 2,
          "unitPrice": 450000,
          "sku": {
            "id": 10,
            "value": "ao-thun-01",
            "price": 450000,
            "product": { "id": 5, "name": "Áo Thun Nike" }
          }
        }
      ]
    }
  ]
}
```

---

## 17.2 Lấy chi tiết tab

|              |                              |
| ------------ | ---------------------------- |
| **Đường dẫn API** | `GET /pos/tabs/:tabId`       |
| **Xác thực** | Bearer Token (Seller)        |
| **Mô tả**    | Lấy thông tin chi tiết một tab kèm toàn bộ item. |

**Mã lỗi**

| Mã lỗi              | Status | Mô tả |
| ------------------- | ------ | ----- |
| `POS_TAB_NOT_FOUND` | 404    | Không tìm thấy tab |

---

## 17.3 Mở tab mới

|              |                       |
| ------------ | --------------------- |
| **Đường dẫn API** | `POST /pos/tabs`      |
| **Xác thực** | Bearer Token (Seller) |
| **Mô tả**    | Tạo tab bán hàng mới cho một shop. Shop phải thuộc sở hữu của người bán. |

**Nội dung yêu cầu**

| Trường       | Kiểu     | Bắt buộc | Mô tả                                     |
| ------------ | -------- | -------- | ----------------------------------------- |
| `shopId`     | `number` | Có       | ID shop (phải thuộc người dùng hiện tại)  |
| `name`       | `string` | Có       | Tên tab (vd: "Bàn 5", "Khách đi đường")  |
| `customerId` | `number` | Không    | ID khách hàng (nếu đã đăng ký)            |
| `note`       | `string` | Không    | Ghi chú đơn hàng                          |

```json
// Request
{
  "shopId": 1,
  "name": "Bàn 5",
  "customerId": 42,
  "note": "Khách yêu cầu không hành"
}
```

**Phản hồi** `201 Created` — `POS.TabCreated`

```json
{
  "success": true,
  "statusCode": 201,
  "message": "POS.TabCreated",
  "data": {
    "id": 3,
    "name": "Bàn 5",
    "status": "OPEN",
    "shopId": 1,
    "customerId": 42,
    "items": []
  }
}
```

**Mã lỗi**

| Mã lỗi                     | Status | Mô tả |
| -------------------------- | ------ | ----- |
| `POS_SHOP_NOT_FOUND`       | 404    | Shop không tồn tại hoặc không thuộc người bán |
| `POS_CUSTOMER_NOT_FOUND`   | 404    | Khách hàng không tồn tại |

---

## 17.4 Thêm/Cập nhật item trong tab

|              |                                             |
| ------------ | ------------------------------------------- |
| **Đường dẫn API** | `POST /pos/tabs/:tabId/items`               |
| **Xác thực** | Bearer Token (Seller)                       |
| **Mô tả**    | Upsert item vào tab: nếu SKU đã tồn tại trong tab → cập nhật số lượng; nếu chưa → thêm mới. Số lượng = 0 → xóa item. SKU phải thuộc về shop trong tab. |

**Nội dung yêu cầu**

| Trường     | Kiểu     | Bắt buộc | Mô tả               |
| ---------- | -------- | -------- | ------------------- |
| `skuId`    | `number` | Có       | ID SKU              |
| `quantity` | `number` | Có       | Số lượng (≥0)       |

```json
// Request
{ "skuId": 10, "quantity": 3 }
```

**Phản hồi** `200 OK` — `POS.ItemUpserted`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "POS.ItemUpserted",
  "data": {
    "id": 1,
    "tabId": 3,
    "skuId": 10,
    "quantity": 3,
    "unitPrice": 450000
  }
}
```

**Mã lỗi**

| Mã lỗi                          | Status | Mô tả |
| ------------------------------- | ------ | ----- |
| `POS_TAB_NOT_FOUND`             | 404    | Tab không tồn tại |
| `POS_TAB_ALREADY_CLOSED`        | 422    | Tab đã đóng (đã checkout) |
| `POS_SKU_NOT_BELONG_TO_SHOP`    | 422    | SKU không thuộc shop trong tab |
| `POS_CUSTOMER_REQUIRED`         | 400    | Yêu cầu phải có khách hàng (nếu shop config) |

---

## 17.5 Xóa item khỏi tab

|              |                                              |
| ------------ | -------------------------------------------- |
| **Đường dẫn API** | `DELETE /pos/tabs/:tabId/items/:skuId`       |
| **Xác thực** | Bearer Token (Seller)                        |
| **Mô tả**    | Xóa một item (theo SKU ID) khỏi tab.        |

**Phản hồi** `200 OK` — `POS.ItemRemoved`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "POS.ItemRemoved"
}
```

---

## 17.6 Checkout tab

|              |                                        |
| ------------ | -------------------------------------- |
| **Đường dẫn API** | `POST /pos/tabs/:tabId/checkout`       |
| **Xác thực** | Bearer Token (Seller)                  |
| **Mô tả**    | Checkout tab: tạo đơn hàng từ các item trong tab, đóng tab (`status = CLOSED`). Tab phải có ít nhất 1 item. Tất cả item phải thuộc cùng 1 shop. |

**Nội dung yêu cầu**

| Trường           | Kiểu     | Bắt buộc  | Mô tả |
| ---------------- | -------- | --------- | ----- |
| `paymentMethod`  | `enum`   | Có        | `CASH` \| `BANK_TRANSFER` \| `STRIPE` |
| `customerId`     | `number` | Không     | ID khách hàng (ghi nhận vào đơn) |
| `idempotencyKey` | `string` | Khuyến nghị| Tránh checkout trùng |

```json
// Request
{
  "paymentMethod": "CASH",
  "customerId": 42,
  "idempotencyKey": "pos-checkout-table5-20260319"
}
```

**Phản hồi** `200 OK` — `POS.CheckedOut`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "POS.CheckedOut",
  "data": {
    "tabId": 3,
    "tabStatus": "CLOSED",
    "order": {
      "id": 15,
      "status": "PENDING_PAYMENT",
      "totalPrice": 1350000,
      "paymentMethod": "CASH"
    }
  }
}
```

**Mã lỗi**

| Mã lỗi                          | Status | Mô tả |
| ------------------------------- | ------ | ----- |
| `POS_TAB_NOT_FOUND`             | 404    | Tab không tồn tại |
| `POS_TAB_ALREADY_CLOSED`        | 422    | Tab đã đóng trước đó |
| `POS_TAB_EMPTY`                 | 400    | Tab không có item nào |
| `POS_CUSTOMER_REQUIRED`         | 400    | Bắt buộc phải có khách hàng |
| `ORDER_ALREADY_PROCESSING`      | 409    | Idempotency key trùng |

---

## Bảng mã lỗi POS

| Mã lỗi                       | Status | Message Key                  | Mô tả |
| ---------------------------- | ------ | ---------------------------- | ----- |
| `POS_TAB_NOT_FOUND`          | 404    | `POS.TabNotFound`            | Tab không tồn tại |
| `POS_TAB_ALREADY_CLOSED`     | 422    | `POS.TabAlreadyClosed`       | Tab đã đóng |
| `POS_TAB_EMPTY`              | 400    | `POS.TabEmpty`               | Tab không có item |
| `POS_SKU_NOT_BELONG_TO_SHOP` | 422    | `POS.SkuNotBelongToShop`     | SKU không thuộc shop |
| `POS_CUSTOMER_REQUIRED`      | 400    | `POS.CustomerRequired`       | Thiếu thông tin khách hàng |
| `POS_CUSTOMER_NOT_FOUND`     | 404    | `POS.CustomerNotFound`       | Khách hàng không tồn tại |
| `POS_SHOP_NOT_FOUND`         | 404    | `POS.ShopNotFound`           | Shop không tồn tại |
