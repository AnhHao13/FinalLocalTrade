# Test Cases - Module Template

## Mục tiêu

- Mô tả rõ phạm vi kiểm thử của module.
- Liệt kê test case theo đúng format chuẩn vận hành.

## Danh sách test case

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |
| MOD-01 | Happy path mẫu | Endpoint hoạt động đúng theo contract | Dữ liệu nền hợp lệ đã được chuẩn bị | Body/query/header hợp lệ | 1) Gọi API 2) Ghi nhận response 3) Đối chiếu dữ liệu | HTTP thành công; message key đúng; dữ liệu trả về đúng contract |

## Ghi chú thực thi

- Ưu tiên chạy theo thứ tự: happy path -> validation -> authorization -> side effect.
- Nếu có cache, queue, webhook, transaction hoặc external provider thì thêm test case tương ứng.
