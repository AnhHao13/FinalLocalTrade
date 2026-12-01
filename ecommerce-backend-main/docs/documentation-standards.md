# Documentation Standards

## Mục tiêu

- Giữ API docs và test-case docs đồng nhất, dễ review, dễ onboarding và dễ tái sử dụng.
- Bảo đảm tài liệu phản ánh đúng runtime thay vì mô tả cảm tính.

## Chuẩn API Docs

Mỗi tài liệu API theo module cần có tối thiểu các phần sau:

1. Phạm vi module và base path.
2. Quy tắc xác thực, phân quyền, rate limit nếu có.
3. Danh sách endpoint theo thứ tự use case chính.
4. Cấu trúc request/response dựa trên contract thực tế.
5. Error code, message key và điều kiện phát sinh.
6. Ghi chú nghiệp vụ hoặc side effect quan trọng.

## Chuẩn Test Case Docs

Mọi test-case markdown phải dùng cùng một cấu trúc bảng sau:

| ID | Test Case Description | Require | Pre-Condition | Data Test Case | Test Case Procedure | Expected Output |
| --- | --- | --- | --- | --- | --- | --- |

### Quy ước điền dữ liệu

- `ID`: mã duy nhất, ổn định, bám theo module.
- `Test Case Description`: mô tả ngắn, rõ mục tiêu kiểm thử.
- `Require`: yêu cầu hoặc behavior cần xác nhận.
- `Pre-Condition`: dữ liệu nền, trạng thái hệ thống hoặc quyền cần có trước khi chạy.
- `Data Test Case`: payload, params, headers hoặc dữ liệu đầu vào liên quan.
- `Test Case Procedure`: các bước thực thi ngắn gọn, đánh số rõ ràng.
- `Expected Output`: HTTP status, message key, error code, dữ liệu chính cần xác nhận.

## Quy tắc bắt buộc

- Dùng đúng endpoint, enum, message key, error code theo code hiện tại.
- Không mô tả output bằng văn bản mơ hồ nếu có thể chỉ ra field cụ thể.
- Với response chuẩn, luôn ưu tiên kiểm tra `success`, `statusCode`, `message`, `data`.
- Với lỗi, luôn ưu tiên kiểm tra `statusCode`, `errorCode`, `message`, `traceId` khi có.
- Không ghi business assumption không có trong code.

## Mẫu áp dụng

- Chỉ mục API: `docs/API.md`
- Kế hoạch refactor theo đợt: `docs/shared-refactor-waves.md`
- Mẫu test case: `docs/test-cases/_template.md`
- Mẫu đã rewrite đầy đủ: `docs/test-cases/10-address.md`
