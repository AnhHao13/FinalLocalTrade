# Test Cases - Users (Admin)

## Mục tiêu

- Xác nhận luồng quản trị người dùng: tạo, danh sách, chi tiết, cập nhật, xóa mềm.
- Xác nhận ràng buộc phân quyền, validation và side-effects (cache/session revoke).

## Danh sách test case

| ID      | Test Case Description                     | Require                                  | Pre-Condition                                   | Data Test Case                                                     | Test Case Procedure | Expected Output                                                                |
| ------- | ----------------------------------------- | -------------------------------------------- | ----------------------------------------------- | ------------------------------------------------------------------ | -------------------------------------- | ------------------------------------------------------------------------------ |
| USER-01 | Tạo user thành công                       | `POST /users` tạo user mới với role hợp lệ   | Admin đã đăng nhập; role đích tồn tại và active | Body tạo user hợp lệ (email mới, password/confirmPassword, roleId) | 1) Gọi API tạo user 2) Kiểm tra DB     | HTTP `201`; user được tạo; password hash; `createdById` đúng; message i18n key |
| USER-02 | Tạo user thất bại do email trùng          | Không cho phép email trùng                   | Email đã tồn tại                                | Body tạo user với email trùng                                      | 1) Gọi API tạo user                    | HTTP `409`; `errorCode = USER_ALREADY_EXISTS`                                  |
| USER-03 | Tạo user thất bại do role không hợp lệ    | Chỉ cho role tồn tại + active                | roleId không tồn tại hoặc inactive              | Body hợp lệ, `roleId` sai                                          | 1) Gọi API tạo user                    | HTTP `400`; `errorCode = USER_INVALID_ROLE`                                    |
| USER-04 | Lấy danh sách user thành công             | `GET /users` trả phân trang chuẩn            | Admin có quyền xem danh sách                    | Query mặc định                                                     | 1) Gọi `GET /users`                    | HTTP `200`; có `items`, `totalItems`, `page`, `size`, `totalPages`, `hasMore`  |
| USER-05 | Lấy danh sách user với filter/sort hợp lệ | Hỗ trợ filter/sort theo whitelist            | Có dữ liệu mẫu đủ lớn                           | Query `filters[status][$eq]=ACTIVE&sort=createdAt:desc`            | 1) Gọi API list với query              | HTTP `200`; kết quả đúng điều kiện lọc/sắp xếp                                 |
| USER-06 | Filter theo trường không cho phép         | Bỏ qua trường ngoài whitelist                | Có dữ liệu                                      | Query theo trường nhạy cảm (vd `password`)                         | 1) Gọi API list                        | HTTP `200`; không crash; không lọc theo trường cấm                             |
| USER-07 | Xem chi tiết user thành công              | `GET /users/:id` trả đúng user               | User mục tiêu tồn tại                           | `id` hợp lệ                                                        | 1) Gọi API detail                      | HTTP `200`; trả đúng user; không lộ `password`, `totpSecret`                   |
| USER-08 | Xem chi tiết user không tồn tại           | Trả lỗi not found chuẩn                      | User id không tồn tại                           | `id` không có trong DB                                             | 1) Gọi API detail                      | HTTP `404`; `errorCode = USER_NOT_FOUND`                                       |
| USER-09 | Cập nhật user thành công                  | `PATCH /users/:id` cập nhật thông tin hợp lệ | User mục tiêu tồn tại; role mới hợp lệ (nếu có) | Body patch hợp lệ (name/status/roleId)                             | 1) Gọi API update 2) kiểm tra DB       | HTTP `200`; dữ liệu thay đổi đúng; cache liên quan bị invalidate               |
| USER-10 | Cập nhật thất bại khi tự đổi role         | Không cho phép tự đổi role của chính mình    | Admin cập nhật chính account admin              | Body `{ roleId: ... }`                                             | 1) Gọi API update chính mình           | HTTP `403`; `errorCode = USER_CANNOT_UPDATE_SELF_ROLE`                         |
| USER-11 | Xóa user thành công (soft delete)         | `DELETE /users/:id` phải soft-delete         | User mục tiêu tồn tại                           | `id` hợp lệ                                                        | 1) Gọi API delete 2) kiểm tra DB/token | HTTP `200`; `deletedAt` được set; refresh token của user bị revoke             |
| USER-12 | Xóa user thất bại khi tự xóa chính mình   | Không cho phép self-delete                   | Admin xóa chính account admin                   | `id = currentUserId`                                               | 1) Gọi API delete self                 | HTTP `403`; `errorCode = USER_CANNOT_DELETE_SELF`                              |
| USER-13 | Xóa user không tồn tại                    | Trả lỗi not found chuẩn                      | User id không tồn tại                           | `id` không có trong DB                                             | 1) Gọi API delete                      | HTTP `404`; `errorCode = USER_NOT_FOUND`                                       |
| USER-14 | Truy cập Users khi không có quyền         | Guard permission phải chặn                   | Token không có permission phù hợp               | Token của user thường                                              | 1) Gọi endpoint users bất kỳ           | HTTP `403` (hoặc `401` nếu không xác thực), theo policy guard hiện tại         |

## Ghi chú thực thi

- Kiểm tra đầy đủ response envelope chuẩn và i18n key.
- Ưu tiên thứ tự chạy: create -> list/detail -> update -> delete -> negative/permission.
- Với test side-effect, xác minh thêm cache invalidation và session/token revoke.
