# API Đơn hàng (Orders)

Tạo và quản lý đơn hàng từ giỏ hàng. Tất cả endpoint yêu cầu Bearer Token.

---

## 16.1 Lấy danh sách đơn hàng

|              |                                  |
| ------------ | -------------------------------- |
| **Đường dẫn API** | `GET /orders`                    |
| **Xác thực** | Bearer Token                     |
| **Mô tả**    | Lấy danh sách đơn hàng của người dùng hiện tại, có phân trang. |

**Trường lọc**: `status`, `paymentStatus`, `createdAt`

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
        "status": "PENDING_PAYMENT",
        "paymentMethod": "BANK_TRANSFER",
        "paymentStatus": "PENDING",
        "totalPrice": 900000,
        "createdAt": "2026-03-19T10:00:00.000Z",
        "receiver": {
          "recipientName": "Nguyen Van A",
          "phoneNumber": "0812345678",
          "detail": "123 Đường ABC",
          "wardName": "Phường 1",
          "districtName": "Quận 1",
          "provinceName": "TP. Hồ Chí Minh"
        },
        "orderLines": [
          {
            "id": 1,
            "skuId": 10,
            "quantity": 2,
            "unitPrice": 450000,
            "totalPrice": 900000,
            "sku": {
              "id": 10,
              "value": "ao-thun-nike-01",
              "product": { "id": 5, "name": "Áo Thun Nike Basic" }
            }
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

**Giá trị `status`**: `PENDING_PAYMENT` | `PENDING_PICKUP` | `PENDING_DELIVERY` | `DELIVERED` | `RETURNED` | `CANCELLED`

---

## 16.2 Lấy chi tiết đơn hàng

|              |                              |
| ------------ | ---------------------------- |
| **Đường dẫn API** | `GET /orders/:orderId`       |
| **Xác thực** | Bearer Token                 |
| **Mô tả**    | Lấy thông tin chi tiết một đơn hàng. Chỉ chủ sở hữu mới được xem. |

**Mã lỗi**: `ORDER_NOT_FOUND` 404

---

## 16.3 Tạo đơn hàng

|              |                              |
| ------------ | ---------------------------- |
| **Đường dẫn API** | `POST /orders`               |
| **Xác thực** | Bearer Token                 |
| **Mô tả**    | Tạo một hoặc nhiều đơn hàng từ cart item. Đơn từ nhiều shop tách riêng tự động. |

**Nội dung yêu cầu**

| Trường              | Kiểu       | Bắt buộc  | Mô tả |
| ------------------- | ---------- | --------- | ----- |
| `cartItemIds`       | `number[]` | Có        | Mảng ID cart item (≥1) |
| `paymentMethod`     | `enum`     | Có        | `COD` \| `BANK_TRANSFER` \| `STRIPE` |
| `shippingAddressId` | `number`   | Điều kiện | ID địa chỉ đã lưu (hoặc dùng `receiver`) |
| `receiver`          | `object`   | Điều kiện | Thông tin nhận hàng inline |
| `idempotencyKey`    | `string`   | Khuyến nghị | UUID tránh tạo đơn trùng |

**Cấu trúc `receiver`**

| Trường         | Kiểu     | Bắt buộc |
| -------------- | -------- | -------- |
| `recipientName`| `string` | Có |
| `phoneNumber`  | `string` | Có |
| `detail`       | `string` | Có |
| `wardName`     | `string` | Có |
| `districtName` | `string` | Có |
| `provinceName` | `string` | Có |
| `countryCode`  | `string` | Không (mặc định: `VN`) |

```json
// Request
{
  "cartItemIds": [1, 2, 3],
  "paymentMethod": "BANK_TRANSFER",
  "shippingAddressId": 5,
  "idempotencyKey": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Phản hồi** `201 Created` — `Order.Created`

```json
{
  "success": true,
  "statusCode": 201,
  "message": "Order.Created",
  "data": [
    {
      "id": 10,
      "status": "PENDING_PAYMENT",
      "paymentMethod": "BANK_TRANSFER",
      "totalPrice": 900000,
      "payment": {
        "paymentCode": "PAY-20260319-ABCDEF",
        "paymentDetails": {
          "bankName": "Vietcombank",
          "accountNumber": "1234567890",
          "content": "PAY-20260319-ABCDEF"
        }
      }
    }
  ]
}
```

**Mã lỗi**

| Mã lỗi                             | Status | Mô tả |
| ---------------------------------- | ------ | ----- |
| `ORDER_CART_ITEMS_NOT_FOUND`       | 404    | Cart item không hợp lệ |
| `ORDER_SHIPPING_ADDRESS_NOT_FOUND` | 404    | Địa chỉ không tồn tại |
| `ORDER_LINES_REQUIRED`             | 400    | Không có dòng đơn hàng |
| `ORDER_SHIPPING_RECEIVER_REQUIRED` | 400    | Thiếu thông tin người nhận |
| `ORDER_ALREADY_PROCESSING`         | 409    | Idempotency key trùng |

---

## 16.4 Hủy đơn hàng

|              |                                       |
| ------------ | ------------------------------------- |
| **Đường dẫn API** | `PATCH /orders/:orderId/cancel`       |
| **Xác thực** | Bearer Token                          |
| **Mô tả**    | Hủy đơn hàng (`PENDING_PAYMENT` hoặc `PENDING_PICKUP`). Hoàn tồn kho. |

```json
// Request
{ "reason": "Tôi đổi ý không muốn mua nữa" }
```

**Phản hồi** `200 OK` — `Order.Cancelled`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Order.Cancelled",
  "data": { "id": 10, "status": "CANCELLED" }
}
```

**Mã lỗi**

| Mã lỗi                  | Status | Mô tả |
| ----------------------- | ------ | ----- |
| `ORDER_NOT_FOUND`       | 404    | Không tìm thấy đơn hàng |
| `ORDER_NOT_CANCELLABLE` | 422    | Đơn không thể hủy |

---

## Bảng mã lỗi Orders

| Mã lỗi                             | Status | Message Key                      |
| ---------------------------------- | ------ | -------------------------------- |
| `ORDER_NOT_FOUND`                  | 404    | `Order.NotFound`                 |
| `ORDER_NOT_CANCELLABLE`            | 422    | `Order.NotCancellable`           |
| `ORDER_CART_ITEMS_NOT_FOUND`       | 404    | `Order.CartItemsNotFound`        |
| `ORDER_ALREADY_PROCESSING`         | 409    | `Order.AlreadyProcessing`        |
| `ORDER_LINES_REQUIRED`             | 400    | `Order.LinesRequired`            |
| `ORDER_SHIPPING_RECEIVER_REQUIRED` | 400    | `Order.ShippingReceiverRequired` |
| `ORDER_SHIPPING_ADDRESS_NOT_FOUND` | 404    | `Order.ShippingAddressNotFound`  |
