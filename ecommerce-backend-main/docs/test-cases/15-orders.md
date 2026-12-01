# Test Cases - Orders

## Mục tiêu

- Xác nhận module orders xử lý đúng các luồng danh sách đơn hàng, tạo đơn, idempotency và hủy đơn.
- Xác nhận validation địa chỉ giao hàng, cart item ownership, trạng thái đơn và side effects quan trọng.

## Danh sách test case

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| TC-ORDER-01-01 | Lấy danh sách đơn hàng thành công | `GET /orders` phải trả danh sách đơn của user hiện tại | User đã có ít nhất 1 order | Bearer token hợp lệ | 1) Gọi `GET /orders` | HTTP `200`; `data.items` có dữ liệu; item có `orderLines` |
| TC-ORDER-01-02 | Lọc danh sách đơn hàng theo trạng thái | Endpoint hỗ trợ filter `status` | User có order trạng thái `DELIVERED` | Query `filters[status][$eq]=DELIVERED` | 1) Gọi `GET /orders?filters[status][$eq]=DELIVERED` | HTTP `200`; mọi item trả về có `status = "DELIVERED"` |
| TC-ORDER-02-01 | Tạo đơn hàng từ địa chỉ đã lưu thành công | `POST /orders` phải tạo order hợp lệ từ cart item và shipping address | Cart item ID `1`, `2` hợp lệ; shipping address ID `5` tồn tại | Body có `cartItemIds`, `paymentMethod`, `shippingAddressId`, `idempotencyKey` | 1) Gọi `POST /orders` với body hợp lệ 2) Ghi nhận response | HTTP `201`; `data` là mảng order; có `payment.paymentCode`; cart item đã dùng bị loại khỏi giỏ |
| TC-ORDER-02-02 | Tạo đơn hàng với địa chỉ inline thành công | Service cho phép tạo order bằng receiver inline | Cart item ID `3` hợp lệ | Body có `cartItemIds`, `paymentMethod`, `receiver` đầy đủ | 1) Gọi `POST /orders` với receiver inline | HTTP `201`; tạo thành công ít nhất 1 order |
| TC-ORDER-02-03 | Tạo đơn hàng với cart item không tồn tại | Service phải chặn cart item tham chiếu sai | Cart item không tồn tại | Body có `cartItemIds = [999999]` | 1) Gọi `POST /orders` với cart item sai | HTTP `404`; `errorCode = "ORDER_CART_ITEMS_NOT_FOUND"` |
| TC-ORDER-02-04 | Tạo đơn hàng khi thiếu thông tin giao hàng | Service phải yêu cầu `shippingAddressId` hoặc `receiver` | Cart item hợp lệ nhưng không có địa chỉ giao hàng | Body không có `shippingAddressId` và không có `receiver` | 1) Gọi `POST /orders` với body thiếu thông tin giao hàng | HTTP `400`; `errorCode = "ORDER_SHIPPING_RECEIVER_REQUIRED"` |
| TC-ORDER-02-05 | Gửi lại request tạo đơn với cùng idempotency key | Idempotency phải ngăn xử lý trùng | Đã chạy thành công case `TC-ORDER-02-01` với `idempotencyKey = "key-001"` | Gửi lại chính request cũ | 1) Gửi lại request tạo order với cùng `idempotencyKey` | HTTP `409` hoặc response theo policy idempotency hiện tại; không tạo order trùng |
| TC-ORDER-02-06 | Tạo đơn hàng từ nhiều shop | Service phải tách order theo seller/shop | Cart item `1` thuộc Shop A; cart item `2` thuộc Shop B | Body có `cartItemIds = [1, 2]` | 1) Gọi `POST /orders` với cart item nhiều shop | HTTP `201`; `data` là nhiều order riêng biệt theo shop |
| TC-ORDER-03-01 | Hủy đơn trạng thái `PENDING_PAYMENT` thành công | `PATCH /orders/:id/cancel` phải cho phép hủy đơn hợp lệ | Order ID `10` thuộc user hiện tại và có `status = "PENDING_PAYMENT"` | Path param `id=10`; body `{ "reason": "Đổi ý" }` | 1) Gọi `PATCH /orders/10/cancel` | HTTP `200`; `data.status = "CANCELLED"`; tồn kho được hoàn lại theo policy hiện tại |
| TC-ORDER-03-02 | Hủy đơn trạng thái `PENDING_PICKUP` thành công | Service cho phép hủy order khi còn trong trạng thái hủy được | Order ID `10` có `status = "PENDING_PICKUP"` | Path param `id=10` | 1) Gọi `PATCH /orders/10/cancel` | HTTP `200`; `data.status = "CANCELLED"` |
| TC-ORDER-03-03 | Hủy đơn đã giao | Service phải chặn hủy order ở trạng thái không cho phép | Order ID `10` có `status = "DELIVERED"` | Path param `id=10` | 1) Gọi `PATCH /orders/10/cancel` | HTTP `422`; `errorCode = "ORDER_NOT_CANCELLABLE"` |
| TC-ORDER-03-04 | Hủy lại đơn đã hủy | Service phải chặn thao tác hủy lặp trên order đã hủy | Order ID `10` có `status = "CANCELLED"` | Path param `id=10` | 1) Gọi `PATCH /orders/10/cancel` | HTTP `422`; `errorCode = "ORDER_NOT_CANCELLABLE"` |
| TC-ORDER-03-05 | Hủy đơn không thuộc user hiện tại | Ownership phải được kiểm tra trước khi hủy | Order ID `99` thuộc user khác | Path param `id=99` | 1) Gọi `PATCH /orders/99/cancel` | HTTP `404`; `errorCode = "ORDER_NOT_FOUND"` |

## Ghi chú thực thi

- Với case tạo đơn thành công, nên kiểm tra thêm side effect quan trọng: cart item bị loại khỏi giỏ, stock cập nhật, payment record được tạo.
- Với case idempotency, cần xác nhận không phát sinh dữ liệu order trùng kể cả khi client retry.
