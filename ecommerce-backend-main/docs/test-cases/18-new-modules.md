# Test Cases - New Modules

## Mục tiêu

- Xác nhận behavior runtime hiện tại của các module Banner, Coupon, Blog, HR, QR, Conversation, Notification và Feature Flags.
- Chuẩn hóa test cases của các module mới theo cùng một format bảng phục vụ review, UAT và regression test.

## Danh sách test case

### Banner

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| TC-BAN-001 | Lấy danh sách banner public active | `GET /api/banners` chỉ trả banner còn hiệu lực theo policy hiện tại | Có banner active và banner inactive/hết hạn | Không có | 1) Gọi `GET /api/banners` | HTTP `200`; message `General.Ok`; chỉ trả banner active hợp lệ |
| TC-BAN-002 | Tạo banner quản trị thành công | Endpoint admin phải tạo banner hợp lệ | Admin token hợp lệ | Body `{ "title": "Summer", "imageUrl": "https://cdn.example.com/b.jpg", "placement": "HERO", "displayOrder": 1 }` | 1) Gọi `POST /api/admin/banners` với admin token | HTTP `201`; message `Banner.Created` |
| TC-BAN-003 | Tạo banner với URL ảnh sai định dạng | DTO phải validate `imageUrl` đúng chuẩn | Admin token hợp lệ | Body có `imageUrl` không hợp lệ | 1) Gọi `POST /api/admin/banners` với URL sai | HTTP `422`; lỗi validation |
| TC-BAN-004 | Cập nhật banner không tồn tại | Endpoint phải trả not found đúng registry | Banner ID không tồn tại | Path param `id=999999` | 1) Gọi `PATCH /api/admin/banners/999999` | HTTP `404`; `errorCode = "BANNER_NOT_FOUND"`; message `Banner.NotFound` |

### Coupon

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| TC-CPN-001 | Validate coupon hợp lệ | `POST /api/coupons/validate` phải trả coupon hợp lệ và discount amount | Coupon `SALE10` đang active và đủ điều kiện áp dụng | Body `{ "code": "SALE10", "orderAmount": 500000 }` | 1) Gọi `POST /api/coupons/validate` với body hợp lệ | HTTP `200`; message `General.Ok`; `data.isValid = true`; `data.discountAmount > 0` |
| TC-CPN-002 | Validate coupon không tồn tại | Service phải trả not found đúng registry | Coupon code không tồn tại | Body với code không tồn tại | 1) Gọi `POST /api/coupons/validate` với code sai | HTTP `404`; `errorCode = "COUPON_NOT_FOUND"`; message `Coupon.NotFound` |
| TC-CPN-003 | Validate coupon chưa đến thời gian áp dụng | Service phải chặn coupon có `startAt` trong tương lai | Coupon có `startAt` trong tương lai | Body hợp lệ cho coupon tương ứng | 1) Gọi `POST /api/coupons/validate` | HTTP `400`; `errorCode = "COUPON_NOT_STARTED"`; message `Coupon.NotStarted` |
| TC-CPN-004 | Validate coupon đã hết hạn | Service phải chặn coupon quá hạn | Coupon có `endAt` trong quá khứ | Body hợp lệ cho coupon tương ứng | 1) Gọi `POST /api/coupons/validate` | HTTP `400`; `errorCode = "COUPON_EXPIRED"`; message `Coupon.Expired` |
| TC-CPN-005 | Validate coupon không đạt min order | Service phải chặn coupon khi orderAmount nhỏ hơn min order | Coupon có `minOrderAmount = 1000000` | Body `{ "code": "...", "orderAmount": 200000 }` | 1) Gọi `POST /api/coupons/validate` | HTTP `400`; `errorCode = "COUPON_MIN_ORDER_NOT_MET"`; message `Coupon.MinOrderNotMet` |
| TC-CPN-006 | Validate coupon fixed amount lớn hơn order amount | Discount amount không được âm hoặc vượt order amount | Coupon fixed amount = 200000; orderAmount = 100000 | Body `{ "code": "...", "orderAmount": 100000 }` | 1) Gọi `POST /api/coupons/validate` | HTTP `200`; `discountAmount = 100000` |

### Blog

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| TC-BLG-001 | Lấy danh sách blog public | `GET /api/blogs` chỉ trả bài blog được publish | Có blog `PUBLISHED` và blog chưa publish | Không có | 1) Gọi `GET /api/blogs` | HTTP `200`; message `General.Ok`; dữ liệu chỉ gồm bài publish |
| TC-BLG-002 | Lấy chi tiết blog theo slug hợp lệ | `GET /api/blogs/{slug}` phải trả blog detail hợp lệ | Blog có slug tồn tại | Path param `slug` hợp lệ | 1) Gọi `GET /api/blogs/{slug}` | HTTP `200`; message `General.Ok`; trả blog detail đúng slug |
| TC-BLG-003 | Lấy blog theo slug không tồn tại | Endpoint phải trả not found đúng registry | Slug không tồn tại | Path param `slug` sai | 1) Gọi `GET /api/blogs/{slug}` với slug sai | HTTP `404`; `errorCode = "BLOG_NOT_FOUND"`; message `Blog.NotFound` |
| TC-BLG-004 | Tạo blog thành công | Endpoint admin phải tạo blog hợp lệ | Admin token hợp lệ | Body blog hợp lệ theo DTO hiện tại | 1) Gọi `POST /api/admin/blogs` | HTTP `201`; message `Blog.Created` |
| TC-BLG-005 | Publish blog thành công | Endpoint publish phải chuyển trạng thái blog đúng policy | Blog tồn tại và chưa publish | Path param `blogId` hợp lệ | 1) Gọi `POST /api/admin/blogs/{blogId}/publish` | HTTP `201`; message `Blog.Published`; blog chuyển sang trạng thái publish |
| TC-BLG-006 | AI translate thiếu target language | DTO/validation phải chặn request không đủ dữ liệu | Blog tồn tại; admin token hợp lệ | Body thiếu `targetLang` | 1) Gọi `POST /api/admin/blogs/{blogId}/translate` với body thiếu field | HTTP lỗi validation hoặc lỗi service tương ứng; không được thành công |

### HR

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| TC-HR-001 | Clock-in hợp lệ | `POST /api/hr/attendance/clock-in` phải tạo attendance record | User có quyền và `shopId = 1` hợp lệ | Body `{ "shopId": 1, "method": "MANUAL" }` | 1) Gọi `POST /api/hr/attendance/clock-in` | HTTP `201`; message `General.Created`; attendance record được tạo |
| TC-HR-002 | Clock-in trùng trong cùng ngày | Service phải chặn double clock-in khi chưa clock-out | User đã clock-in và chưa clock-out trong ngày | Body hợp lệ cùng `shopId` | 1) Gọi lại `POST /api/hr/attendance/clock-in` | HTTP `400`; `errorCode = "HR_ALREADY_CLOCKED_IN"`; message `HR.AlreadyClockedIn` |
| TC-HR-003 | Clock-out hợp lệ | `POST /api/hr/attendance/clock-out` phải hoàn tất attendance hiện tại | User đã clock-in hợp lệ trong ngày | Body `{ "shopId": 1, "method": "PIN" }` | 1) Gọi `POST /api/hr/attendance/clock-out` | HTTP `201`; message `General.Created`; `totalMinutes` được tính |
| TC-HR-004 | Clock-out khi chưa clock-in | Service phải chặn clock-out nếu chưa có phiên làm việc đang mở | User chưa clock-in | Body hợp lệ | 1) Gọi `POST /api/hr/attendance/clock-out` | HTTP `404`; `errorCode = "HR_NOT_CLOCKED_IN"`; message `HR.NotClockedIn` |
| TC-HR-005 | Lấy attendance theo tháng | Endpoint attendance list phải trả dữ liệu đúng tháng/năm | Có dữ liệu attendance tháng 3/2026 | Query `shopId=1&month=3&year=2026` | 1) Gọi `GET /api/hr/attendance?shopId=1&month=3&year=2026` | HTTP `200`; message `General.Ok`; trả danh sách attendance trong tháng |
| TC-HR-006 | Gọi báo cáo thiếu `shopId` | DTO phải validate `shopId` bắt buộc | Không có | Query chỉ có `month` và `year` | 1) Gọi `GET /api/hr/attendance/report?month=3&year=2026` | HTTP `422`; lỗi validation |

### QR

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| TC-QR-001 | Tạo QR mới thành công | `POST /api/qr` phải tạo mã QR hợp lệ | User có quyền hợp lệ | Body `{ "type": "PRODUCT_SKU", "referenceId": 1 }` | 1) Gọi `POST /api/qr` với body hợp lệ | HTTP `201`; message `General.Created`; có `code` theo pattern hệ thống |
| TC-QR-002 | Tạo lại QR với cùng type và reference khi QR cũ còn active | Service phải trả QR active hiện có theo policy hiện tại | Đã có QR active cho cùng `type` và `referenceId` | Gửi lại payload giống case trước | 1) Gọi lại `POST /api/qr` với payload cũ | HTTP `201`; trả bản ghi QR active đã có; không tạo bản ghi trùng mới |
| TC-QR-003 | Resolve QR hợp lệ ở endpoint public | `GET /api/qr/{code}` phải trả entity tương ứng | Có QR code hợp lệ, chưa hết hạn, chưa deactivate | Path param `code` hợp lệ | 1) Gọi `GET /api/qr/{code}` | HTTP `200`; message `General.Ok`; có `type`, `referenceId`, `entity` |
| TC-QR-004 | Resolve QR không tồn tại hoặc hết hạn | Endpoint phải trả not found đúng registry | QR code sai, hết hạn hoặc đã deactivate | Path param `code` không hợp lệ | 1) Gọi `GET /api/qr/{code}` với code sai | HTTP `404`; `errorCode = "QR_NOT_FOUND"`; message `QR.NotFound` |
| TC-QR-005 | Deactivate QR thành công | `DELETE /api/qr/{code}` phải deactivate mã QR theo policy hiện tại | QR code hợp lệ đang active | Path param `code` hợp lệ | 1) Gọi `DELETE /api/qr/{code}` | HTTP `200`; message `General.Ok`; `data.count >= 0` |

### Conversation

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| TC-CONV-001 | Tạo conversation AI support | `POST /api/conversations` phải tạo conversation AI support hợp lệ | User đăng nhập hợp lệ | Body `{ "type": "AI_SUPPORT" }` | 1) Gọi `POST /api/conversations` với body hợp lệ | HTTP `201`; message `General.Created`; có participant owner; hệ thống gửi tin nhắn chào AI theo policy hiện tại |
| TC-CONV-002 | Gửi message với attachment hợp lệ | `POST /api/conversations/{id}/messages` phải chấp nhận attachment đúng enum | Conversation tồn tại và user là participant | Body có `content` và attachment `IMAGE` hợp lệ | 1) Gọi `POST /api/conversations/{id}/messages` | HTTP `201`; message `General.Created` |
| TC-CONV-003 | Gửi message với attachment type sai enum | DTO phải chặn attachment type không hợp lệ | Conversation tồn tại và user là participant | Body có attachment `type = "image"` | 1) Gọi `POST /api/conversations/{id}/messages` với enum sai | HTTP `422`; lỗi validation |
| TC-CONV-004 | Đọc messages khi không phải participant | Service phải chặn user ngoài conversation | User không thuộc conversation hiện tại | Path param `id` hợp lệ của conversation khác | 1) Gọi `GET /api/conversations/{id}/messages` | HTTP `403`; `errorCode = "CONVERSATION_NOT_PARTICIPANT"`; message `Conversation.NotParticipant` |
| TC-CONV-005 | Mark read conversation thành công | `POST /api/conversations/{id}/read` phải cập nhật `lastReadAt` | User là participant hợp lệ | Path param `id` conversation hợp lệ | 1) Gọi `POST /api/conversations/{id}/read` | HTTP `201`; message `General.Created`; `lastReadAt` được cập nhật |

### Notification

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| TC-NOTIF-001 | Lấy danh sách notifications | `GET /api/notifications` phải trả pagination object và unread count | User có notification hợp lệ | Query `page=1&limit=20` | 1) Gọi `GET /api/notifications?page=1&limit=20` | HTTP `200`; message `General.Ok`; `data` có `items`, `total`, `unreadCount` |
| TC-NOTIF-002 | Đánh dấu một notification là đã đọc | Endpoint mark-read phải cập nhật record theo ownership | Notification thuộc user hiện tại | Path param `notificationId` hợp lệ | 1) Gọi `PATCH /api/notifications/{notificationId}/read` | HTTP `200`; message `Notification.Read`; `data.count` phản ánh số bản ghi cập nhật |
| TC-NOTIF-003 | Đánh dấu tất cả notifications là đã đọc | Endpoint mark-all-read phải cập nhật nhiều bản ghi theo user hiện tại | User có nhiều notification chưa đọc | Không có | 1) Gọi `PATCH /api/notifications/read-all` | HTTP `200`; message `Notification.AllRead`; `data.count >= 0` |
| TC-NOTIF-004 | Xóa notification của chính user | Endpoint delete phải thao tác đúng ownership | Notification thuộc user hiện tại | Path param `notificationId` hợp lệ | 1) Gọi `DELETE /api/notifications/{notificationId}` | HTTP `200`; message `Notification.Deleted`; `data.count` là `1` hoặc `0` theo policy hiện tại |
| TC-NOTIF-005 | Kết nối WebSocket thiếu token | Gateway phải từ chối kết nối không có token hợp lệ | Không có token hợp lệ | Connect namespace `/notifications` không gửi token | 1) Mở socket tới namespace `/notifications` không kèm token | Socket bị disconnect ngay sau connect |
| TC-NOTIF-006 | Join user room qua WebSocket thành công | Event `join-user-room` phải join đúng room của user từ token | WebSocket đã kết nối bằng token hợp lệ | Event `join-user-room` | 1) Kết nối socket hợp lệ 2) Emit `join-user-room` | Nhận response có `room = "user:{userId}"` với `userId` lấy từ token đã verify |

### Feature Flags

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| TC-FF-001 | Lấy toàn bộ feature flags ở endpoint public | `GET /api/feature-flags` phải truy cập công khai | Có dữ liệu feature flags trong hệ thống | Không có | 1) Gọi `GET /api/feature-flags` | HTTP `200`; message `General.Ok`; `data` là object key-boolean |
| TC-FF-002 | Cập nhật feature flag hợp lệ | `PATCH /api/admin/feature-flags/{key}` phải update đúng key hợp lệ | Admin token hợp lệ; flag key tồn tại | Path param `key=PAYMENT_MOMO`; body `{ "isEnabled": false }` | 1) Gọi `PATCH /api/admin/feature-flags/PAYMENT_MOMO` với body hợp lệ | HTTP `200`; message `General.Ok`; record trả về có `isEnabled = false` |
| TC-FF-003 | Cập nhật feature flag với key không hợp lệ | Service phải chặn key không thuộc allowlist | Admin token hợp lệ | Path param `key=UNKNOWN_FLAG`; body `{ "isEnabled": true }` | 1) Gọi `PATCH /api/admin/feature-flags/UNKNOWN_FLAG` | HTTP `400`; `errorCode = "FEATURE_FLAG_INVALID_KEY"`; message `FeatureFlag.InvalidKey` |
| TC-FF-004 | Cập nhật feature flag khi thiếu `isEnabled` | DTO phải validate body cập nhật | Admin token hợp lệ | Body `{}` | 1) Gọi `PATCH /api/admin/feature-flags/PAYMENT_MOMO` với body rỗng | HTTP `422`; lỗi validation |
| TC-FF-005 | Kiểm tra dữ liệu đồng bộ sau khi update flag | Giá trị mới phải phản ánh ngay ở endpoint public sau update | Đã update thành công một flag hợp lệ | Bước 1 update `isEnabled = false` rồi gọi GET | 1) Gọi `PATCH` cập nhật key hợp lệ 2) Gọi `GET /api/feature-flags` | Endpoint public trả giá trị mới đúng với key vừa cập nhật |

## Ghi chú thực thi

- Ưu tiên xác nhận đủ response envelope: `success`, `statusCode`, `message`, `data` cho success và `errorCode`, `traceId` cho error khi có.
- Với notification gateway và conversation, nên kiểm tra cả quyền truy cập lẫn ownership, không chỉ status code.
