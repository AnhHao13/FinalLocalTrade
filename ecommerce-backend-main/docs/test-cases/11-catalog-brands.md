# Test Cases - Catalog Brands

## Mục tiêu

- Xác nhận module brand xử lý đúng luồng danh sách, chi tiết, tạo, cập nhật và xóa mềm.
- Xác nhận validation, auth guard và response contract của module catalog brands.

## Danh sách test case

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| TC-BRAND-01-01 | Lấy danh sách thương hiệu thành công có dữ liệu | `GET /brands` trả dữ liệu phân trang đúng contract | Đã có ít nhất 1 brand chưa bị xóa mềm | Header Bearer token hợp lệ | 1) Gọi `GET /brands` 2) Ghi nhận response body | HTTP `200`; `data.items` không rỗng; `data.totalItems >= 1` |
| TC-BRAND-01-02 | Lấy danh sách thương hiệu rỗng | Endpoint trả pagination object kể cả khi không có brand | Không có brand nào hoặc toàn bộ đã xóa mềm | Header Bearer token hợp lệ | 1) Gọi `GET /brands` | HTTP `200`; `data.items = []`; `data.totalItems = 0` |
| TC-BRAND-01-03 | Lấy danh sách thương hiệu với phân trang | Endpoint hỗ trợ `page` và `size` | Có hơn 2 brand hợp lệ | Query `page=2&size=2` | 1) Gọi `GET /brands?page=2&size=2` | HTTP `200`; `data.page = 2`; `data.size = 2`; số item tối đa 2 |
| TC-BRAND-01-04 | Lọc brand theo tên | Endpoint hỗ trợ filter field `name` | Có dữ liệu brand chứa từ khóa cần lọc | Query `filters[name][$contains]=Nike` | 1) Gọi `GET /brands?filters[name][$contains]=Nike` | HTTP `200`; tất cả item trả về có `name` chứa `Nike` |
| TC-BRAND-01-05 | Truy cập danh sách brand khi thiếu token | Endpoint protected phải bị auth guard chặn | Không có | Không gửi Authorization header | 1) Gọi `GET /brands` không kèm token | HTTP `401`; request bị từ chối bởi auth guard |
| TC-BRAND-02-01 | Lấy chi tiết brand thành công | `GET /brands/:id` trả đúng brand và translations | Brand ID `1` tồn tại và có translation | Path param `id=1` | 1) Gọi `GET /brands/1` | HTTP `200`; `data.id = 1`; `data.brandTranslations` có ít nhất 1 phần tử |
| TC-BRAND-02-02 | Lấy chi tiết brand không tồn tại | Endpoint phải trả lỗi not found đúng registry | Brand ID không tồn tại | Path param `id=999999` | 1) Gọi `GET /brands/999999` | HTTP `404`; `errorCode = "CATALOG_BRAND_NOT_FOUND"` |
| TC-BRAND-02-03 | Lấy chi tiết brand với ID sai kiểu | Endpoint phải validate param ID | Không có | Path param `id=abc` | 1) Gọi `GET /brands/abc` | HTTP `422`; lỗi validation cho param số nguyên |
| TC-BRAND-03-01 | Tạo brand thành công | `POST /brands` tạo brand và translations hợp lệ | User có Bearer token hợp lệ và có quyền phù hợp | Body có `name`, `logo`, `translations` cho `vi` và `en` | 1) Gọi `POST /brands` với body hợp lệ 2) Kiểm tra response | HTTP `201`; `data.id` mới được tạo; `data.brandTranslations` chứa các bản dịch đã gửi |
| TC-BRAND-03-02 | Tạo brand khi thiếu `translations` | DTO tạo brand phải yêu cầu `translations` | User có Bearer token hợp lệ | Body chỉ có `name` | 1) Gọi `POST /brands` với body thiếu `translations` | HTTP `422`; lỗi validation cho trường `translations` |
| TC-BRAND-03-03 | Tạo brand khi `translations` rỗng | DTO phải chặn mảng translation rỗng | User có Bearer token hợp lệ | Body có `translations: []` | 1) Gọi `POST /brands` với `translations` rỗng | HTTP `422`; lỗi validation do số phần tử tối thiểu không đạt |
| TC-BRAND-03-04 | Tạo brand khi thiếu `name` | DTO phải yêu cầu `name` hợp lệ | User có Bearer token hợp lệ | Body chỉ có `translations` | 1) Gọi `POST /brands` với body thiếu `name` | HTTP `422`; lỗi validation cho trường `name` |
| TC-BRAND-03-05 | Tạo brand khi thiếu token | Endpoint protected phải chặn request không auth | Không có | Body tạo brand hợp lệ nhưng không gửi token | 1) Gọi `POST /brands` không kèm token | HTTP `401`; request bị auth guard chặn |
| TC-BRAND-04-01 | Cập nhật tên brand thành công | `PATCH /brands/:id` cho phép cập nhật một phần | Brand ID `1` tồn tại | Path param `id=1`; body `{ "name": "Nike Pro" }` | 1) Gọi `PATCH /brands/1` với body cập nhật tên | HTTP `200`; `data.name = "Nike Pro"` |
| TC-BRAND-04-02 | Cập nhật toàn bộ translations của brand | Service phải thay thế tập translation theo payload mới | Brand ID `1` tồn tại | Body chỉ chứa `translations` mới cho `vi` | 1) Gọi `PATCH /brands/1` với body translation mới 2) Kiểm tra dữ liệu trả về | HTTP `200`; chỉ còn translation mới theo payload cập nhật |
| TC-BRAND-04-03 | Cập nhật brand không tồn tại | Endpoint phải trả lỗi not found đúng registry | Brand ID không tồn tại | Path param `id=999999`; body `{ "name": "X" }` | 1) Gọi `PATCH /brands/999999` | HTTP `404`; `errorCode = "CATALOG_BRAND_NOT_FOUND"` |
| TC-BRAND-04-04 | Cập nhật brand với body rỗng | Partial update phải idempotent khi không có thay đổi | Brand ID `1` tồn tại | Body `{}` | 1) Gọi `PATCH /brands/1` với body rỗng | HTTP `200`; dữ liệu giữ nguyên; không phát sinh lỗi |
| TC-BRAND-05-01 | Xóa brand thành công | `DELETE /brands/:id` phải thực hiện soft delete đúng | Brand ID `2` tồn tại | Path param `id=2` | 1) Gọi `DELETE /brands/2` 2) Gọi lại danh sách brand | HTTP `200`; message key đúng; brand không còn xuất hiện trong `GET /brands` |
| TC-BRAND-05-02 | Xóa brand không tồn tại | Endpoint phải trả lỗi not found đúng registry | Brand ID không tồn tại | Path param `id=999999` | 1) Gọi `DELETE /brands/999999` | HTTP `404`; `errorCode = "CATALOG_BRAND_NOT_FOUND"` |
| TC-BRAND-05-03 | Xóa brand khi thiếu token | Endpoint protected phải chặn request không auth | Không có | Path param `id=1`; không gửi token | 1) Gọi `DELETE /brands/1` không kèm token | HTTP `401`; request bị auth guard chặn |

## Ghi chú thực thi

- Ưu tiên kiểm tra thêm response envelope chuẩn: `success`, `statusCode`, `message`, `data`.
- Với các case not found hoặc validation, cần xác nhận đúng `errorCode` và `message` theo registry/runtime hiện tại.
