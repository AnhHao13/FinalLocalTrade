# Test Cases - Catalog Products

## Mục tiêu

- Xác nhận module product xử lý đúng danh sách admin/public, tạo mới, publish/unpublish và xóa mềm.
- Xác nhận validation dữ liệu liên quan brand, category, SKU và response contract của module products.

## Danh sách test case

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| TC-PROD-01-01 | Lấy danh sách sản phẩm admin thành công | `GET /products` phải trả toàn bộ sản phẩm cho luồng quản trị | Có sản phẩm đã publish và chưa publish | Bearer token hợp lệ | 1) Gọi `GET /products` | HTTP `200`; `data.items` có thể chứa cả sản phẩm chưa publish |
| TC-PROD-01-02 | Lấy danh sách sản phẩm admin khi thiếu token | Endpoint quản trị phải bị auth guard chặn | Không có | Không gửi Authorization header | 1) Gọi `GET /products` không kèm token | HTTP `401`; request bị auth guard chặn |
| TC-PROD-02-01 | Lấy danh sách sản phẩm public chỉ gồm hàng đã publish | `GET /products/public` chỉ được trả sản phẩm đã publish | Có 5 sản phẩm trong đó 3 đã publish và 2 chưa publish | Không có | 1) Gọi `GET /products/public` | HTTP `200`; `data.totalItems = 3`; mọi item có `publishedAt != null` |
| TC-PROD-02-02 | Lọc danh sách sản phẩm public theo brand | Endpoint public hỗ trợ filter `brandId` | Có sản phẩm thuộc brand ID `1` | Query `filters[brandId][$eq]=1` | 1) Gọi `GET /products/public?filters[brandId][$eq]=1` | HTTP `200`; các item trả về đều thuộc brand `1` |
| TC-PROD-03-01 | Tạo sản phẩm thành công | `POST /products` tạo product, translations và SKU hợp lệ | Brand ID `1` và category ID `2` tồn tại | Body có `name`, `brandId`, `categoryIds`, `basePrice`, `translations`, `skus` | 1) Gọi `POST /products` với body hợp lệ 2) Ghi nhận response | HTTP `201`; `data.id` mới; `data.publishedAt = null`; `data.skus` có dữ liệu đúng |
| TC-PROD-03-02 | Tạo sản phẩm với brand không tồn tại | Service phải chặn brand tham chiếu không hợp lệ | Brand ID không tồn tại | Body hợp lệ nhưng `brandId = 999999` | 1) Gọi `POST /products` với brand sai | HTTP `404`; `errorCode = "CATALOG_BRAND_NOT_FOUND"` |
| TC-PROD-03-03 | Tạo sản phẩm với category không tồn tại | Service phải chặn category tham chiếu không hợp lệ | Category ID không tồn tại | Body hợp lệ nhưng `categoryIds = [999999]` | 1) Gọi `POST /products` với category sai | HTTP `404`; `errorCode = "CATALOG_CATEGORY_BATCH_NOT_FOUND"` |
| TC-PROD-03-04 | Tạo sản phẩm khi thiếu SKU | DTO tạo product phải yêu cầu danh sách SKU hợp lệ | User có Bearer token hợp lệ | Body không có `skus` hoặc `skus = []` | 1) Gọi `POST /products` với body thiếu SKU | HTTP `422`; lỗi validation |
| TC-PROD-04-01 | Publish sản phẩm thành công | `POST /products/:id/publish` phải publish đúng sản phẩm | Product ID `5` tồn tại và chưa publish | Path param `id=5` | 1) Gọi `POST /products/5/publish` 2) Gọi `GET /products/public` | HTTP `200`; `data.publishedAt != null`; sản phẩm xuất hiện ở danh sách public |
| TC-PROD-04-02 | Unpublish sản phẩm thành công | `POST /products/:id/unpublish` phải bỏ publish đúng sản phẩm | Product ID `5` đang publish | Path param `id=5` | 1) Gọi `POST /products/5/unpublish` | HTTP `200`; `data.publishedAt = null` |
| TC-PROD-05-01 | Xóa sản phẩm thành công | `DELETE /products/:id` phải thực hiện soft delete đúng | Product ID `5` tồn tại | Path param `id=5` | 1) Gọi `DELETE /products/5` 2) Gọi lại endpoint list | HTTP `200`; message key đúng; sản phẩm không còn xuất hiện trong danh sách phù hợp |
| TC-PROD-05-02 | Xóa sản phẩm không tồn tại | Endpoint phải trả lỗi not found đúng registry | Product ID không tồn tại | Path param `id=999999` | 1) Gọi `DELETE /products/999999` | HTTP `404`; `errorCode = "CATALOG_PRODUCT_NOT_FOUND"` |

## Ghi chú thực thi

- Với case public list, cần xác nhận cả logic ẩn sản phẩm chưa publish, không chỉ số lượng bản ghi.
- Với case create, nên verify thêm quan hệ product-brand-category-SKU ở database nếu chạy UAT/e2e.
