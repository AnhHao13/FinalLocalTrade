# Test Cases - Languages

## Mục tiêu

- Xác nhận luồng quản lý ngôn ngữ: tạo, danh sách, chi tiết, cập nhật, xóa.
- Xác nhận đúng phân quyền và cơ chế cache cho endpoint công khai/riêng tư.

## Danh sách test case

| ID      | Test Case Description                           | Require                                  | Pre-Condition                        | Data Test Case                      | Test Case Procedure | Expected Output                                                     |
| ------- | ----------------------------------------------- | -------------------------------------------- | ------------------------------------ | ----------------------------------- | ------------------------------------------- | ------------------------------------------------------------------- |
| LANG-01 | Tạo ngôn ngữ thành công                         | `POST /languages` tạo mới hợp lệ             | Admin đã đăng nhập                   | `{ id: "ja", name: "日本語" }`      | 1) Gọi API tạo ngôn ngữ 2) Kiểm tra DB      | HTTP `201`; bản ghi tạo thành công; cache `language:` bị invalidate |
| LANG-02 | Tạo ngôn ngữ thất bại do trùng mã               | Không cho phép trùng `id` ngôn ngữ           | Đã có `id=vi`                        | Body với `id=vi`                    | 1) Gọi API tạo ngôn ngữ                     | HTTP `409`; `errorCode = LANGUAGE_ALREADY_EXISTS`                   |
| LANG-03 | Tạo ngôn ngữ thất bại do dữ liệu không hợp lệ   | Validation bắt buộc (độ dài, field required) | Admin đã đăng nhập                   | Body thiếu `name` hoặc `id` quá dài | 1) Gọi API tạo ngôn ngữ                     | HTTP `422`; trả danh sách lỗi validation                            |
| LANG-04 | Lấy danh sách ngôn ngữ công khai thành công     | `GET /languages` public                      | Không yêu cầu đăng nhập              | Không có                            | 1) Gọi API danh sách                        | HTTP `200`; trả danh sách ngôn ngữ hợp lệ                           |
| LANG-05 | Lấy danh sách ngôn ngữ từ cache                 | Endpoint danh sách có cache                  | Đã gọi list ít nhất 1 lần trước đó   | Không có                            | 1) Gọi `GET /languages` nhiều lần liên tiếp | HTTP `200`; dữ liệu nhất quán; cache hit theo policy hiện hành      |
| LANG-06 | Lấy chi tiết ngôn ngữ thành công                | `GET /languages/:id` public                  | Ngôn ngữ tồn tại                     | `id=vi`                             | 1) Gọi API chi tiết                         | HTTP `200`; trả đúng ngôn ngữ và metadata liên quan                 |
| LANG-07 | Lấy chi tiết ngôn ngữ thất bại do không tồn tại | Trả not found chuẩn                          | `id` không tồn tại                   | `id=xx`                             | 1) Gọi API chi tiết                         | HTTP `404`; `errorCode = LANGUAGE_NOT_FOUND`                        |
| LANG-08 | Cập nhật ngôn ngữ thành công                    | `PUT /languages/:id` cập nhật hợp lệ         | Admin đã đăng nhập; ngôn ngữ tồn tại | `{ name: "Vietnamese" }`            | 1) Gọi API cập nhật 2) kiểm tra DB          | HTTP `200`; dữ liệu cập nhật đúng; cache liên quan bị invalidate    |
| LANG-09 | Cập nhật ngôn ngữ thất bại do không tồn tại     | Trả not found chuẩn                          | `id` không tồn tại                   | `id=xx`, body hợp lệ                | 1) Gọi API cập nhật                         | HTTP `404`; `errorCode = LANGUAGE_NOT_FOUND`                        |
| LANG-10 | Cập nhật ngôn ngữ thất bại do chưa đăng nhập    | Endpoint mutate bắt buộc auth                | Không có access token                | Body hợp lệ                         | 1) Gọi API cập nhật không token             | HTTP `401`                                                          |
| LANG-11 | Xóa ngôn ngữ thành công                         | `DELETE /languages/:id` xóa hợp lệ           | Admin đã đăng nhập; ngôn ngữ tồn tại | `id=ja`                             | 1) Gọi API xóa 2) gọi lại API chi tiết      | HTTP `200`; lần gọi chi tiết sau đó trả `404`                       |
| LANG-12 | Xóa ngôn ngữ thất bại do không tồn tại          | Trả not found chuẩn                          | `id` không tồn tại                   | `id=xx`                             | 1) Gọi API xóa                              | HTTP `404`; `errorCode = LANGUAGE_NOT_FOUND`                        |

## Ghi chú thực thi

- Kiểm tra response envelope chuẩn và i18n key.
- Với test cache, xác nhận tính nhất quán dữ liệu trước/sau mutation.
