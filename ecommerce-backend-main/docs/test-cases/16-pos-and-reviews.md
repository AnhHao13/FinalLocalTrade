# Test Cases - POS And Reviews

## Mục tiêu

- Xác nhận module POS xử lý đúng luồng tạo tab, upsert item, checkout và khóa trạng thái tab.
- Xác nhận module review xử lý đúng luồng danh sách đánh giá, tạo mới, cập nhật và các điều kiện eligibility.

## Danh sách test case

### POS

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| TC-POS-01-01 | Tạo tab POS thành công | `POST /pos/tabs` phải tạo tab mới ở trạng thái `OPEN` | Shop ID `1` thuộc seller đang đăng nhập | Body `{ "shopId": 1, "name": "Bàn 5" }` | 1) Gọi `POST /pos/tabs` với body hợp lệ | HTTP `201`; `data.status = "OPEN"`; `data.items = []` |
| TC-POS-01-02 | Tạo tab POS với shop không thuộc seller | Service phải chặn truy cập shop không thuộc ownership hiện tại | Shop ID không thuộc seller hiện tại | Body `{ "shopId": 999, "name": "Bàn 1" }` | 1) Gọi `POST /pos/tabs` với shop không hợp lệ | HTTP `404`; `errorCode = "POS_SHOP_NOT_FOUND"` |
| TC-POS-02-01 | Thêm item mới vào tab POS | `POST /pos/tabs/:id/items` phải thêm item hợp lệ vào tab đang mở | Tab ID `3` đang `OPEN`; SKU ID `10` thuộc Shop `1` | Path param `id=3`; body `{ "skuId": 10, "quantity": 2 }` | 1) Gọi `POST /pos/tabs/3/items` với body hợp lệ | HTTP `200`; `data.quantity = 2` |
| TC-POS-02-02 | Upsert item đã có trong tab POS | Service phải set lại quantity theo payload hiện tại | SKU ID `10` đã tồn tại trong tab với `quantity = 2` | Body `{ "skuId": 10, "quantity": 5 }` | 1) Gọi lại `POST /pos/tabs/3/items` với cùng SKU | HTTP `200`; `data.quantity = 5` |
| TC-POS-02-03 | Gửi quantity bằng 0 để xóa item khỏi tab | Service phải xóa item khỏi tab khi quantity bằng 0 | Tab ID `3` đang `OPEN`; item đã tồn tại | Body `{ "skuId": 10, "quantity": 0 }` | 1) Gọi `POST /pos/tabs/3/items` với quantity bằng 0 | HTTP `200`; item bị xóa khỏi tab |
| TC-POS-02-04 | Thêm SKU không thuộc shop của tab | Service phải chặn SKU không thuộc cùng shop | Tab thuộc Shop `1`; SKU thuộc shop khác | Body có `skuId` của shop khác | 1) Gọi `POST /pos/tabs/:id/items` với SKU không cùng shop | HTTP `422`; `errorCode = "POS_SKU_NOT_BELONG_TO_SHOP"` |
| TC-POS-02-05 | Thao tác trên tab đã checkout | Service phải chặn cập nhật item khi tab đã `CLOSED` | Tab ID `3` đã checkout và `status = "CLOSED"` | Body item hợp lệ bất kỳ | 1) Gọi `POST /pos/tabs/3/items` với tab đã đóng | HTTP `422`; `errorCode = "POS_TAB_ALREADY_CLOSED"` |
| TC-POS-03-01 | Checkout tab POS thành công | `POST /pos/tabs/:id/checkout` phải đóng tab và tạo order | Tab ID `3` có ít nhất 2 item hợp lệ | Body `{ "paymentMethod": "CASH" }` | 1) Gọi `POST /pos/tabs/3/checkout` 2) Ghi nhận response | HTTP `200`; `data.tabStatus = "CLOSED"`; `data.order.id` tồn tại |
| TC-POS-03-02 | Checkout tab POS rỗng | Service phải chặn checkout tab không có item | Tab tồn tại nhưng không có item nào | Body `{ "paymentMethod": "CASH" }` | 1) Gọi `POST /pos/tabs/:id/checkout` với tab rỗng | HTTP `400`; `errorCode = "POS_TAB_EMPTY"` |
| TC-POS-03-03 | Checkout tab đã đóng | Service phải chặn checkout lặp trên tab `CLOSED` | Tab đã ở trạng thái `CLOSED` | Body `{ "paymentMethod": "CASH" }` | 1) Gọi `POST /pos/tabs/:id/checkout` với tab đã đóng | HTTP `422`; `errorCode = "POS_TAB_ALREADY_CLOSED"` |

### Reviews

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| TC-REVIEW-01-01 | Lấy danh sách review công khai thành công | `GET /reviews/products/:productId` phải trả pagination object của review | Product ID `5` có review hợp lệ | Path param `productId=5` | 1) Gọi `GET /reviews/products/5` không kèm token | HTTP `200`; `data.items` là mảng; mỗi item có `author` và `medias` |
| TC-REVIEW-01-02 | Lấy danh sách review của sản phẩm không có đánh giá | Endpoint phải trả danh sách rỗng thay vì lỗi | Product ID `999` không có review | Path param `productId=999` | 1) Gọi `GET /reviews/products/999` | HTTP `200`; `data.items = []`; `data.totalItems = 0` |
| TC-REVIEW-01-03 | Lọc review theo rating | Endpoint hỗ trợ filter `rating` | Product ID `5` có nhiều review với rating khác nhau | Query `filters[rating][$eq]=5` | 1) Gọi `GET /reviews/products/5?filters[rating][$eq]=5` | HTTP `200`; mọi item trả về có `rating = 5` |
| TC-REVIEW-02-01 | Tạo review thành công | `POST /reviews` phải cho phép user đánh giá order đã đủ điều kiện | Order ID `10` thuộc user hiện tại; `status = "DELIVERED"`; có product ID `5` | Body có `orderId`, `productId`, `rating`, `comment`, `medias` | 1) Gọi `POST /reviews` với body hợp lệ | HTTP `201`; `data.id` được tạo thành công |
| TC-REVIEW-02-02 | Tạo review cho order chưa giao | Service phải chặn review nếu order chưa đủ điều kiện | Order có `status = "PENDING_DELIVERY"` | Body tương tự case thành công | 1) Gọi `POST /reviews` với order chưa giao | HTTP `422`; `errorCode = "REVIEW_ORDER_NOT_ELIGIBLE"` |
| TC-REVIEW-02-03 | Tạo review trùng cho cùng order và product | Service phải ngăn duplicate review theo policy hiện tại | Đã tồn tại review cho `orderId = 10` và `productId = 5` | Gửi lại cùng payload nghiệp vụ | 1) Gọi lại `POST /reviews` với cùng order-product | HTTP `409`; `errorCode = "REVIEW_ALREADY_EXISTS"` |
| TC-REVIEW-02-04 | Tạo review với rating ngoài phạm vi | DTO phải validate rating trong khoảng cho phép | Không có | Body có `rating = 6` | 1) Gọi `POST /reviews` với rating không hợp lệ | HTTP `422`; lỗi validation cho `rating` |
| TC-REVIEW-03-01 | Cập nhật review thành công | `PATCH /reviews/:id` phải cho phép owner cập nhật review | Review ID `1` thuộc user hiện tại | Path param `id=1`; body `{ "rating": 4, "comment": "Cập nhật lại" }` | 1) Gọi `PATCH /reviews/1` với body hợp lệ | HTTP `200`; `data.rating = 4` |
| TC-REVIEW-03-02 | Cập nhật review không thuộc user hiện tại | Service phải chặn thao tác update trên review của user khác | Review ID `99` thuộc user khác | Path param `id=99`; body `{ "rating": 3 }` | 1) Gọi `PATCH /reviews/99` | HTTP `404`; `errorCode = "REVIEW_NOT_FOUND"` |

## Ghi chú thực thi

- Với POS checkout, nên kiểm tra thêm side effect quan trọng: tab biến thành `CLOSED`, order được tạo, tab không còn ở danh sách tab mở.
- Với review create/update, cần xác nhận ownership và điều kiện order eligibility đúng theo runtime hiện tại.
