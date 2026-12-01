# API Giỏ hàng (Cart)

Quản lý giỏ hàng của người dùng. Tất cả endpoint yêu cầu Bearer Token.

---

## 15.1 Lấy giỏ hàng

|              |                                                    |
| ------------ | -------------------------------------------------- |
| **Đường dẫn API** | `GET /cart`                                        |
| **Xác thực** | Bearer Token                                       |
| **Mô tả**    | Lấy giỏ hàng của người dùng hiện tại, gồm tất cả cart item với thông tin SKU và sản phẩm. |

**Phản hồi** `200 OK`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "General.Ok",
  "data": [
    {
      "id": 1,
      "userId": 5,
      "skuId": 10,
      "quantity": 2,
      "createdAt": "2026-03-19T10:00:00.000Z",
      "sku": {
        "id": 10,
        "value": "ao-thun-nike-01",
        "price": 450000,
        "stock": 98,
        "image": "https://cdn.example.com/sku.jpg",
        "product": {
          "id": 5,
          "name": "Áo Thun Nike Basic",
          "images": ["https://cdn.example.com/product.jpg"]
        }
      }
    }
  ]
}
```

---

## 15.2 Thêm sản phẩm vào giỏ

|              |                                         |
| ------------ | --------------------------------------- |
| **Đường dẫn API** | `POST /cart/items`                      |
| **Xác thực** | Bearer Token                            |
| **Mô tả**    | Thêm SKU vào giỏ hàng. Nếu SKU đã tồn tại trong giỏ, số lượng sẽ được cộng thêm. |

**Nội dung yêu cầu**

| Trường     | Kiểu     | Bắt buộc | Mô tả                           |
| ---------- | -------- | -------- | ------------------------------- |
| `skuId`    | `number` | Có       | ID SKU cần thêm vào giỏ         |
| `quantity` | `number` | Có       | Số lượng (≥1)                   |

```json
// Request
{ "skuId": 10, "quantity": 2 }
```

**Phản hồi** `201 Created` — `Cart.ItemAdded`

```json
{
  "success": true,
  "statusCode": 201,
  "message": "Cart.ItemAdded",
  "data": {
    "id": 1,
    "userId": 5,
    "skuId": 10,
    "quantity": 2
  }
}
```

**Mã lỗi**

| Mã lỗi               | Status | Mô tả |
| -------------------- | ------ | ----- |
| `CART_SKU_NOT_FOUND` | 404    | SKU không tồn tại hoặc đã bị xóa |
| `CART_STOCK_EXCEEDED`| 422    | Số lượng vượt quá tồn kho |

---

## 15.3 Cập nhật số lượng

|              |                                           |
| ------------ | ----------------------------------------- |
| **Đường dẫn API** | `PATCH /cart/items/:cartItemId`           |
| **Xác thực** | Bearer Token                              |
| **Mô tả**    | Đặt lại số lượng của một cart item. Gửi `quantity = 0` để xóa item. |

**Path Parameters**

| Tham số      | Kiểu     | Mô tả          |
| ------------ | -------- | -------------- |
| `cartItemId` | `number` | ID cart item   |

**Nội dung yêu cầu**

| Trường     | Kiểu     | Bắt buộc | Mô tả                      |
| ---------- | -------- | -------- | -------------------------- |
| `quantity` | `number` | Có       | Số lượng mới (≥0)           |

```json
// Request
{ "quantity": 3 }
```

**Phản hồi** `200 OK` — `Cart.ItemUpdated`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Cart.ItemUpdated",
  "data": {
    "id": 1,
    "quantity": 3
  }
}
```

**Mã lỗi**

| Mã lỗi                    | Status | Mô tả |
| ------------------------- | ------ | ----- |
| `CART_ITEM_NOT_FOUND`     | 404    | Cart item không tồn tại hoặc không thuộc user này |
| `CART_STOCK_EXCEEDED`     | 422    | Số lượng vượt quá tồn kho |

---

## 15.4 Xóa item khỏi giỏ

|              |                                           |
| ------------ | ----------------------------------------- |
| **Đường dẫn API** | `DELETE /cart/items/:cartItemId`          |
| **Xác thực** | Bearer Token                              |
| **Mô tả**    | Xóa một item khỏi giỏ hàng.              |

**Phản hồi** `200 OK` — `Cart.ItemRemoved`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Cart.ItemRemoved"
}
```

**Mã lỗi**

| Mã lỗi                | Status | Mô tả |
| --------------------- | ------ | ----- |
| `CART_ITEM_NOT_FOUND` | 404    | Cart item không tồn tại |

---

## Bảng mã lỗi Cart

| Mã lỗi                | Status | Message Key             | Mô tả |
| --------------------- | ------ | ----------------------- | ----- |
| `CART_ITEM_NOT_FOUND` | 404    | `Cart.ItemNotFound`     | Không tìm thấy cart item |
| `CART_SKU_NOT_FOUND`  | 404    | `Cart.SkuNotFound`      | SKU không tồn tại |
| `CART_STOCK_EXCEEDED` | 422    | `Cart.StockExceeded`    | Số lượng vượt tồn kho |
