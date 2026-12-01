# Test Cases - Permissions (Admin)

## Mục tiêu

- Xác nhận luồng quản trị quyền: tạo, danh sách, chi tiết, cập nhật, xóa mềm.
- Xác nhận uniqueness của cặp `path + method` và hành vi cache invalidation.

## Danh sách test case

| ID      | Test Case Description                                     | Require                                    | Pre-Condition                       | Data Test Case                                   | Test Case Procedure | Expected Output                                                               |
| ------- | --------------------------------------------------------- | ---------------------------------------------- | ----------------------------------- | ------------------------------------------------ | ----------------------------------------- | ----------------------------------------------------------------------------- |
| PERM-01 | Tạo permission thành công                                 | `POST /permissions` tạo mới hợp lệ             | Admin đã đăng nhập                  | `{ name, path: "/users", method: "GET" }`        | 1) Gọi API tạo permission 2) kiểm tra DB  | HTTP `201`; permission được tạo; cache `permission:` bị invalidate            |
| PERM-02 | Tạo permission thất bại do trùng path+method              | Cặp `path+method` phải unique                  | Đã có permission `GET /users`       | Body tạo permission với cùng `path+method`       | 1) Gọi API tạo permission                 | HTTP `409`; `errorCode = PERMISSION_ALREADY_EXISTS`                           |
| PERM-03 | Tạo permission thành công khi cùng path nhưng khác method | Uniqueness theo cặp path+method                | Đã có `GET /users`                  | Body `{ path: "/users", method: "POST" }`        | 1) Gọi API tạo permission                 | HTTP `201`; tạo thành công                                                    |
| PERM-04 | Tạo permission thất bại do method không hợp lệ            | Method phải thuộc enum cho phép                | Admin đã đăng nhập                  | `{ name, path: "/test", method: "INVALID" }`     | 1) Gọi API tạo permission                 | HTTP `422`; lỗi validation enum                                               |
| PERM-05 | Lấy danh sách permissions thành công                      | `GET /permissions` trả phân trang chuẩn        | Admin có quyền xem permissions      | Query mặc định                                   | 1) Gọi API list permissions               | HTTP `200`; có `items`, `totalItems`, `page`, `size`, `totalPages`, `hasMore` |
| PERM-06 | Lấy danh sách permissions với filter/sort                 | Hỗ trợ filter/sort theo whitelist              | Có dữ liệu permissions              | Query `filters[method][$eq]=GET&sort=module:asc` | 1) Gọi API list với query                 | HTTP `200`; dữ liệu đúng điều kiện lọc/sắp xếp                                |
| PERM-07 | Xem chi tiết permission thành công                        | `GET /permissions/:id` trả đúng bản ghi        | Permission mục tiêu tồn tại         | `id` hợp lệ                                      | 1) Gọi API detail                         | HTTP `200`; thông tin permission đầy đủ                                       |
| PERM-08 | Xem chi tiết permission không tồn tại                     | Trả lỗi not found chuẩn                        | Permission id không tồn tại         | `id` không có trong DB                           | 1) Gọi API detail                         | HTTP `404`; `errorCode = PERMISSION_NOT_FOUND`                                |
| PERM-09 | Cập nhật permission thành công                            | `PATCH /permissions/:id` cập nhật field hợp lệ | Permission mục tiêu tồn tại         | Body patch hợp lệ (name/description/path/method) | 1) Gọi API update 2) kiểm tra DB          | HTTP `200`; dữ liệu cập nhật đúng; cache liên quan bị invalidate              |
| PERM-10 | Cập nhật permission thất bại do trùng path+method         | Vẫn phải giữ uniqueness sau update             | Đã có permission khác trùng cặp mới | Body patch tạo cặp trùng                         | 1) Gọi API update                         | HTTP `409`; `errorCode = PERMISSION_ALREADY_EXISTS`                           |
| PERM-11 | Cập nhật permission không tồn tại                         | Trả lỗi not found chuẩn                        | Permission id không tồn tại         | `id` không có trong DB                           | 1) Gọi API update                         | HTTP `404`; `errorCode = PERMISSION_NOT_FOUND`                                |
| PERM-12 | Xóa permission thành công (soft-delete)                   | `DELETE /permissions/:id` xóa mềm              | Permission mục tiêu tồn tại         | `id` hợp lệ                                      | 1) Gọi API delete 2) kiểm tra DB          | HTTP `200`; xóa mềm thành công; cache bị invalidate                           |
| PERM-13 | Xóa permission không tồn tại                              | Trả lỗi not found chuẩn                        | Permission id không tồn tại         | `id` không có trong DB                           | 1) Gọi API delete                         | HTTP `404`; `errorCode = PERMISSION_NOT_FOUND`                                |
| PERM-14 | Xóa permission đang được role tham chiếu                  | Không phá vỡ consistency role-permission       | Permission đang được gán role       | `id` permission có liên kết role                 | 1) Gọi API delete 2) kiểm tra role detail | HTTP `200` hoặc lỗi theo policy hiện hành; không gây crash/inconsistent state |

## Ghi chú thực thi

- Kiểm tra response envelope chuẩn và i18n key.
- Với các case liên quan cache, verify qua lần gọi lặp sau mutation.
