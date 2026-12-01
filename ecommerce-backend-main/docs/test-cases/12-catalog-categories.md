# Test Cases - Catalog Categories

## Mục tiêu

- Xác nhận module category xử lý đúng luồng danh sách, cây danh mục, chi tiết, tạo, cập nhật và xóa.
- Xác nhận validation quan hệ cha-con, cache và response contract của module categories.

## Danh sách test case

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| TC-CAT-01-01 | Lấy danh sách category thành công ở endpoint public | `GET /categories` phải truy cập công khai và trả pagination object | Có dữ liệu category hợp lệ | Không gửi token | 1) Gọi `GET /categories` | HTTP `200`; `data.items` là mảng; endpoint không yêu cầu Authorization |
| TC-CAT-01-02 | Lọc danh sách category theo danh mục cha | Endpoint hỗ trợ filter `parentCategoryId` | Có category con thuộc parent ID `1` | Query `filters[parentCategoryId][$eq]=1` | 1) Gọi `GET /categories?filters[parentCategoryId][$eq]=1` | HTTP `200`; tất cả item có `parentCategoryId = 1` |
| TC-CAT-01-03 | Tìm kiếm category theo tên | Endpoint hỗ trợ filter `name` | Có category chứa từ khóa `thời trang` | Query `filters[name][$contains]=thời trang` | 1) Gọi `GET /categories?filters[name][$contains]=thời trang` | HTTP `200`; các item trả về có tên khớp điều kiện |
| TC-CAT-02-01 | Lấy cây category thành công | `GET /categories/tree` phải trả cấu trúc phân cấp | Có category gốc và category con hợp lệ | Không có | 1) Gọi `GET /categories/tree` | HTTP `200`; `data` là mảng category gốc; mỗi item có `childrenCategories` |
| TC-CAT-02-02 | Lấy cây category với cache hoạt động | Endpoint tree phải dùng cache để giảm truy vấn lặp lại | Có dữ liệu category hợp lệ | Không có | 1) Gọi `GET /categories/tree` lần 1 2) Gọi lại lần 2 | Cả hai response đều `200`; dữ liệu giống nhau; lần 2 dùng cache |
| TC-CAT-03-01 | Lấy chi tiết category thành công | `GET /categories/:id` trả đúng category và quan hệ | Category ID `1` tồn tại | Path param `id=1` | 1) Gọi `GET /categories/1` | HTTP `200`; `data.id = 1`; có `parentCategory` và `childrenCategories` theo dữ liệu thực tế |
| TC-CAT-03-02 | Lấy chi tiết category không tồn tại | Endpoint phải trả lỗi not found đúng registry | Category ID không tồn tại | Path param `id=999999` | 1) Gọi `GET /categories/999999` | HTTP `404`; `errorCode = "CATALOG_CATEGORY_NOT_FOUND"` |
| TC-CAT-04-01 | Tạo category gốc thành công | `POST /categories` cho phép tạo category không có parent | User có Bearer token hợp lệ | Body có `name`, `logo`, `translations`, không truyền `parentCategoryId` | 1) Gọi `POST /categories` với body hợp lệ | HTTP `201`; `data.parentCategoryId = null` |
| TC-CAT-04-02 | Tạo category con thành công | `POST /categories` cho phép tạo category con với parent hợp lệ | Category cha ID `1` tồn tại | Body hợp lệ và có `parentCategoryId = 1` | 1) Gọi `POST /categories` với body category con | HTTP `201`; `data.parentCategoryId = 1` |
| TC-CAT-04-03 | Tạo category với parent không tồn tại | Service phải chặn tham chiếu parent không hợp lệ | Category cha không tồn tại | Body có `parentCategoryId = 999999` | 1) Gọi `POST /categories` với parent sai | HTTP `404`; `errorCode = "CATALOG_CATEGORY_NOT_FOUND"` |
| TC-CAT-04-04 | Tạo category khi thiếu `translations` | DTO tạo category phải validate translation bắt buộc | User có Bearer token hợp lệ | Body chỉ có `name` | 1) Gọi `POST /categories` với body thiếu `translations` | HTTP `422`; lỗi validation |
| TC-CAT-05-01 | Cập nhật tên category thành công | `PATCH /categories/:id` cho phép partial update | Category ID `1` tồn tại | Body `{ "name": "Thời trang & Phụ kiện" }` | 1) Gọi `PATCH /categories/1` | HTTP `200`; dữ liệu category được cập nhật |
| TC-CAT-05-02 | Cập nhật category với chính nó làm parent | Service phải chặn self-parent | Category ID `1` tồn tại | Body `{ "parentCategoryId": 1 }` | 1) Gọi `PATCH /categories/1` với body self-parent | HTTP `422`; `errorCode = "CATALOG_CATEGORY_SELF_PARENT"` |
| TC-CAT-05-03 | Cập nhật category không tồn tại | Endpoint phải trả lỗi not found đúng registry | Category ID không tồn tại | Path param `id=999999`; body `{ "name": "X" }` | 1) Gọi `PATCH /categories/999999` | HTTP `404`; `errorCode = "CATALOG_CATEGORY_NOT_FOUND"` |
| TC-CAT-06-01 | Xóa category cha có category con | Xóa category cha phải xử lý quan hệ con theo policy hiện tại | Category ID `1` tồn tại và có các con ID `2`, `3` | Path param `id=1` | 1) Gọi `DELETE /categories/1` 2) Kiểm tra dữ liệu category con | HTTP `200`; category cha bị xóa; category con có `parentCategoryId = null` theo policy hiện tại |
| TC-CAT-06-02 | Xóa category không tồn tại | Endpoint phải trả lỗi not found đúng registry | Category ID không tồn tại | Path param `id=999999` | 1) Gọi `DELETE /categories/999999` | HTTP `404`; `errorCode = "CATALOG_CATEGORY_NOT_FOUND"` |

## Ghi chú thực thi

- Với các case tree/category detail, nên kiểm tra luôn cấu trúc quan hệ trả về thay vì chỉ HTTP status.
- Với case cache, ưu tiên quan sát metric/log hoặc spy repository nếu chạy automation test.
