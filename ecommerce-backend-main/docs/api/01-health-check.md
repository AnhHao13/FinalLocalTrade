# Health Check API

Cung cấp các endpoint kiểm tra tình trạng hệ thống, dùng cho Kubernetes probes và hệ thống giám sát.

---

## 1.1 Kiểm tra sức khỏe tổng thể

|                   |                                                                    |
| ----------------- | ------------------------------------------------------------------ |
| **Đường dẫn API** | `GET /health`                                                      |
| **Xác thực**      | Công khai                                                          |
| **Mô tả**         | Trả về trạng thái tổng thể của hệ thống bao gồm database và Redis. |

**Phản hồi** `200 OK`

```json
{
  "status": "healthy | degraded | unhealthy",
  "timestamp": "2026-02-27T10:00:00.000Z",
  "uptime": 3600,
  "services": {
    "database": "up | down",
    "redis": "up | down"
  },
  "version": "1.0.0"
}
```

| Trường              | Kiểu     | Mô tả                                                                            |
| ------------------- | -------- | -------------------------------------------------------------------------------- |
| `status`            | `string` | `healthy` (tất cả OK), `degraded` (một số dịch vụ lỗi), `unhealthy` (tất cả lỗi) |
| `timestamp`         | `string` | Thời điểm kiểm tra (ISO 8601)                                                    |
| `uptime`            | `number` | Thời gian hoạt động (giây)                                                       |
| `services.database` | `string` | Trạng thái kết nối PostgreSQL                                                    |
| `services.redis`    | `string` | Trạng thái kết nối Redis                                                         |
| `version`           | `string` | Phiên bản ứng dụng                                                               |

---

## 1.2 Liveness Probe

|                   |                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `GET /health/live`                                                                     |
| **Xác thực**      | Công khai                                                                              |
| **Mô tả**         | Kiểm tra ứng dụng có đang chạy không. Kubernetes sẽ restart pod nếu endpoint này fail. |

**Phản hồi** `200 OK`

```json
{ "status": "ok" }
```

---

## 1.3 Readiness Probe

|                   |                                                                                                                                                      |
| ----------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `GET /health/ready`                                                                                                                                  |
| **Xác thực**      | Công khai                                                                                                                                            |
| **Mô tả**         | Kiểm tra ứng dụng có sẵn sàng nhận request không. Kubernetes sẽ ngừng route traffic nếu endpoint này fail. Yêu cầu database phải kết nối thành công. |

**Phản hồi** `200 OK`

```json
{ "status": "ready" }
```

**Lỗi** `503` — Dịch vụ chưa sẵn sàng (database không kết nối được)
