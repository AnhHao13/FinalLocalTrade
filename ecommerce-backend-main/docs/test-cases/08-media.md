# Test Cases - Media

## Mục tiêu

- Xác nhận luồng upload media qua presigned URL (single và batch).
- Xác nhận validation MIME/size/folder, trạng thái record media và hành vi xác thực.

## Danh sách test case

| ID       | Test Case Description                                       | Require                                   | Pre-Condition                         | Data Test Case                                       | Test Case Procedure | Expected Output                                                                                             |
| -------- | ----------------------------------------------------------- | --------------------------------------------- | ------------------------------------- | ---------------------------------------------------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| MEDIA-01 | Tạo presigned URL thành công (single)                       | `POST /media/presign` trả URL upload hợp lệ   | User đã đăng nhập; cấu hình S3 hợp lệ | Body hợp lệ: filename, folder, contentType, size     | 1) Gọi API presign 2) kiểm tra response + DB | HTTP `201`; có `presignedUrl`, `key`, `expiresAt`; media record trạng thái `PENDING`                        |
| MEDIA-02 | Tạo presigned URL thất bại do MIME không hợp lệ theo folder | MIME phải khớp policy của folder              | User đã đăng nhập                     | Body với MIME không được phép (vd video cho avatars) | 1) Gọi API presign                           | HTTP `400`/`422` theo policy; `errorCode = MEDIA_INVALID_FILE_TYPE` hoặc lỗi validation tương ứng           |
| MEDIA-03 | Tạo presigned URL thất bại do file quá lớn                  | Size phải nhỏ hơn giới hạn folder             | User đã đăng nhập                     | Body có `size` vượt ngưỡng                           | 1) Gọi API presign                           | HTTP `400`; `errorCode = MEDIA_FILE_TOO_LARGE`                                                              |
| MEDIA-04 | Tạo presigned URL thất bại do folder/contentType sai enum   | DTO validation strict                         | User đã đăng nhập                     | Body có `folder`/`contentType` ngoài enum            | 1) Gọi API presign                           | HTTP `422`; lỗi validation                                                                                  |
| MEDIA-05 | Tạo presigned URL thất bại do thiếu field bắt buộc          | DTO bắt buộc đầy đủ field                     | User đã đăng nhập                     | Body thiếu `folder` hoặc `contentType` hoặc `size`   | 1) Gọi API presign                           | HTTP `422`; lỗi validation chi tiết                                                                         |
| MEDIA-06 | Tạo presigned URL thất bại do chưa đăng nhập                | Endpoint presign yêu cầu auth                 | Không có access token                 | Body hợp lệ                                          | 1) Gọi API presign không token               | HTTP `401`                                                                                                  |
| MEDIA-07 | Presign thất bại do S3 chưa cấu hình                        | Hệ thống phải trả lỗi rõ ràng                 | S3 credentials/bucket không hợp lệ    | Body hợp lệ                                          | 1) Gọi API presign                           | HTTP `500`; `errorCode = MEDIA_PRESIGN_FAILED`; không để lại dữ liệu rác trái policy                        |
| MEDIA-08 | Tạo presigned URL batch thành công                          | `POST /media/presign/batch` hỗ trợ nhiều file | User đã đăng nhập; S3 hợp lệ          | `files` chứa nhiều item hợp lệ                       | 1) Gọi API batch presign                     | HTTP `201`; trả danh sách result cho từng file hợp lệ                                                       |
| MEDIA-09 | Batch presign partial success                               | File hợp lệ vẫn được xử lý nếu có file lỗi    | User đã đăng nhập                     | `files` gồm item hợp lệ và item lỗi                  | 1) Gọi API batch presign                     | HTTP thành công theo policy hiện hành; các item lỗi được phản ánh phù hợp, item hợp lệ vẫn có presigned URL |
| MEDIA-10 | Batch presign thất bại khi toàn bộ file lỗi                 | Không trả thành công giả                      | User đã đăng nhập                     | `files` toàn item vi phạm policy                     | 1) Gọi API batch presign                     | HTTP lỗi theo policy; `errorCode = MEDIA_PRESIGN_FAILED` hoặc validation tương ứng                          |
| MEDIA-11 | Batch presign thất bại do mảng rỗng/quá giới hạn            | Validation số lượng file                      | User đã đăng nhập                     | `files=[]` hoặc số phần tử vượt ngưỡng               | 1) Gọi API batch presign                     | HTTP `422`; lỗi validation                                                                                  |
| MEDIA-12 | Key generation đúng format                                  | Key phải chuẩn hóa extension và prefix folder | User đã đăng nhập                     | Filename có ký tự đặc biệt/hoa thường lẫn lộn        | 1) Gọi API presign 2) kiểm tra `key`         | HTTP `201`; `key` đúng prefix folder và extension normalize theo policy                                     |

## Ghi chú thực thi

- Xác nhận response envelope chuẩn và i18n key.
- Kiểm tra side effect DB: trạng thái media và metadata tạo mới theo đúng lifecycle.
- Với batch, kiểm tra rõ semantics partial/full failure theo hành vi thực tế của service.
