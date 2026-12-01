# Test Cases - Cart

## Mục tiêu

- Xác nhận module cart xử lý đúng các luồng lấy giỏ hàng, thêm item, cập nhật số lượng và xóa item.
- Xác nhận validation về SKU, tồn kho, ownership và response contract của module cart.

## Danh sách test case

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| TC-CART-01-01 | Lấy giỏ hàng thành công có item | `GET /cart` phải trả đúng item của user hiện tại | User có ít nhất 1 cart item | Bearer token hợp lệ | 1) Gọi `GET /cart` | HTTP `200`; `data` là mảng có item; mỗi item có `sku` và `sku.product` |
| TC-CART-01-02 | Lấy giỏ hàng rỗng | Endpoint phải trả mảng rỗng khi user chưa có cart item | User chưa có item nào trong giỏ | Bearer token hợp lệ | 1) Gọi `GET /cart` | HTTP `200`; `data = []` |
| TC-CART-01-03 | Lấy giỏ hàng khi thiếu token | Endpoint protected phải bị auth guard chặn | Không có | Không gửi Authorization header | 1) Gọi `GET /cart` không kèm token | HTTP `401`; request bị auth guard chặn |
| TC-CART-02-01 | Thêm item mới vào giỏ thành công | `POST /cart/items` phải tạo cart item mới đúng số lượng | SKU ID `10` tồn tại và `stock >= 2` | Body `{ "skuId": 10, "quantity": 2 }` | 1) Gọi `POST /cart/items` với body hợp lệ | HTTP `201`; message key đúng; `data.quantity = 2` |
| TC-CART-02-02 | Thêm lại SKU đã có trong giỏ | Service phải cộng dồn số lượng theo policy hiện tại | SKU ID `10` đã có sẵn trong giỏ với `quantity = 2` | Body `{ "skuId": 10, "quantity": 1 }` | 1) Gọi `POST /cart/items` với cùng SKU | HTTP `201`; cart item được cập nhật thành `quantity = 3` |
| TC-CART-02-03 | Thêm item với SKU không tồn tại | Service phải chặn SKU tham chiếu không hợp lệ | SKU ID không tồn tại | Body `{ "skuId": 999999, "quantity": 1 }` | 1) Gọi `POST /cart/items` với SKU sai | HTTP `404`; `errorCode = "CART_SKU_NOT_FOUND"` |
| TC-CART-02-04 | Thêm item vượt tồn kho | Service phải chặn số lượng vượt stock | SKU ID `10` có `stock = 5` | Body `{ "skuId": 10, "quantity": 10 }` | 1) Gọi `POST /cart/items` với quantity vượt stock | HTTP `422`; `errorCode = "CART_STOCK_EXCEEDED"` |
| TC-CART-02-05 | Thêm item với quantity bằng 0 | DTO phải chặn quantity không hợp lệ | Không có | Body `{ "skuId": 10, "quantity": 0 }` | 1) Gọi `POST /cart/items` với quantity bằng 0 | HTTP `422`; lỗi validation cho quantity |
| TC-CART-03-01 | Cập nhật số lượng cart item thành công | `PATCH /cart/items/:id` phải cập nhật đúng số lượng | Cart item ID `1` tồn tại và thuộc user hiện tại | Path param `id=1`; body `{ "quantity": 5 }` | 1) Gọi `PATCH /cart/items/1` với body hợp lệ | HTTP `200`; `data.quantity = 5` |
| TC-CART-03-02 | Cập nhật cart item không thuộc user | Service phải chặn thao tác trên cart item của user khác | Cart item ID `99` thuộc user khác | Path param `id=99`; body `{ "quantity": 1 }` | 1) Gọi `PATCH /cart/items/99` | HTTP `404`; `errorCode = "CART_ITEM_NOT_FOUND"` |
| TC-CART-03-03 | Cập nhật số lượng vượt tồn kho | Service phải chặn quantity mới vượt stock | SKU của cart item có `stock = 3` | Body `{ "quantity": 10 }` | 1) Gọi `PATCH /cart/items/:id` với quantity vượt stock | HTTP `422`; `errorCode = "CART_STOCK_EXCEEDED"` |
| TC-CART-04-01 | Xóa cart item thành công | `DELETE /cart/items/:id` phải xóa đúng item của user hiện tại | Cart item ID `1` tồn tại và thuộc user hiện tại | Path param `id=1` | 1) Gọi `DELETE /cart/items/1` 2) Gọi lại `GET /cart` | HTTP `200`; message key đúng; item không còn trong giỏ |
| TC-CART-04-02 | Xóa cart item không tồn tại | Endpoint phải trả lỗi not found đúng registry | Cart item ID không tồn tại | Path param `id=999999` | 1) Gọi `DELETE /cart/items/999999` | HTTP `404`; `errorCode = "CART_ITEM_NOT_FOUND"` |

## Ghi chú thực thi

- Cần xác nhận ownership theo user hiện tại ở các case update/delete, không chỉ kiểm tra ID tồn tại.
- Với các case stock, nên verify cả response và dữ liệu stock/SKU liên quan nếu chạy e2e đầy đủ.
