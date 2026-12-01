# Test Cases - Health Check

## Mục tiêu

- Xác nhận endpoint health phản ánh đúng trạng thái dependency (PostgreSQL, Redis).
- Xác nhận liveness/readiness đáp ứng đúng cho probe của hạ tầng.

## Danh sách test case

| ID    | Test Case Description                      | Require                                       | Pre-Condition                                            | Data Test Case | Test Case Procedure | Expected Output                                                                                                            |
| ----- | ------------------------------------------ | ------------------------------------------------- | -------------------------------------------------------- | -------------- | --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| HC-01 | Full health khi mọi dịch vụ hoạt động      | API `GET /health` phải trả trạng thái hệ thống    | Ứng dụng đang chạy; PostgreSQL và Redis đều kết nối được | Không có       | 1) Gọi `GET /health` 2) Ghi nhận response body            | HTTP `200`; `status = "healthy"`; `services.database = "up"`; `services.redis = "up"`; có `timestamp`, `uptime`, `version` |
| HC-02 | Full health khi PostgreSQL lỗi             | API `GET /health` phản ánh trạng thái suy giảm    | PostgreSQL không khả dụng; Redis vẫn hoạt động           | Không có       | 1) Tắt/khoá kết nối PostgreSQL 2) Gọi `GET /health`       | HTTP `200`; `status = "degraded"`; `services.database = "down"`; `services.redis = "up"`                                   |
| HC-03 | Full health khi Redis lỗi                  | API `GET /health` phản ánh trạng thái suy giảm    | Redis không khả dụng; PostgreSQL vẫn hoạt động           | Không có       | 1) Tắt/khoá kết nối Redis 2) Gọi `GET /health`            | HTTP `200`; `status = "degraded"`; `services.database = "up"`; `services.redis = "down"`                                   |
| HC-04 | Full health khi cả PostgreSQL và Redis lỗi | API `GET /health` phản ánh trạng thái không khỏe  | PostgreSQL và Redis đều không khả dụng                   | Không có       | 1) Tắt/khoá cả PostgreSQL và Redis 2) Gọi `GET /health`   | HTTP `200`; `status = "unhealthy"`; `services.database = "down"`; `services.redis = "down"`                                |
| HC-05 | Liveness khi ứng dụng đang chạy            | API `GET /health/live` luôn trả tín hiệu sống     | Ứng dụng đang chạy                                       | Không có       | 1) Gọi `GET /health/live`                                 | HTTP `200`; body `{ "status": "ok" }`                                                                                      |
| HC-06 | Readiness khi hệ thống sẵn sàng            | API `GET /health/ready` trả ready khi DB sẵn sàng | PostgreSQL kết nối được                                  | Không có       | 1) Gọi `GET /health/ready`                                | HTTP `200`; body `{ "status": "ready" }`                                                                                   |
| HC-07 | Readiness khi hệ thống chưa sẵn sàng       | API `GET /health/ready` chặn traffic khi DB lỗi   | PostgreSQL không khả dụng                                | Không có       | 1) Tắt/khoá kết nối PostgreSQL 2) Gọi `GET /health/ready` | HTTP `503`; `errorCode = "OBSERVABILITY_SERVICE_NOT_READY"`; `message` là i18n key                                         |

## Ghi chú thực thi

- Có thể kiểm thử bằng Postman/Newman hoặc e2e script.
- Với môi trường container, ưu tiên thao tác qua `docker compose stop postgres` hoặc `docker compose stop redis` để tái hiện lỗi dependency.
