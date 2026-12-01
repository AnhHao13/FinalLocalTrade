# 24 — HR & Attendance API

## Tổng quan

Tài liệu bám theo `hr.controller.ts`, `hr.service.ts`, `hr.repo.ts` và DTO hiện tại.

**Base path:** `/api/hr`

---

## 24.1 Chấm công vào

### POST /hr/attendance/clock-in

|              |                                                      |
| ------------ | ---------------------------------------------------- |
| **Xác thực** | Bearer Token                                         |
| **Mô tả**    | Tạo bản ghi chấm công vào trong ngày cho user + shop |

### Nội dung yêu cầu

| Trường   | Kiểu     | Bắt buộc | Ràng buộc                                |
| -------- | -------- | -------- | ---------------------------------------- |
| `shopId` | `number` | Có       | integer > 0                              |
| `method` | enum     | Không    | `QR`, `PIN`, `MANUAL` (default `MANUAL`) |
| `qrCode` | `string` | Không    | optional                                 |
| `note`   | `string` | Không    | max 500                                  |

**HTTP 201** - `General.Created`

### Lỗi thường gặp

| HTTP | errorCode               | message               |
| ---- | ----------------------- | --------------------- |
| 400  | `HR_ALREADY_CLOCKED_IN` | `HR.AlreadyClockedIn` |
| 422  | `VALIDATION_ERROR`      | `Validation.Failed`   |

---

## 24.2 Chấm công ra

### POST /hr/attendance/clock-out

| Trường   | Kiểu     | Bắt buộc | Ràng buộc                                |
| -------- | -------- | -------- | ---------------------------------------- |
| `shopId` | `number` | Có       | integer > 0                              |
| `method` | enum     | Không    | `QR`, `PIN`, `MANUAL` (default `MANUAL`) |

**HTTP 201** - `General.Created`

Ghi chú xử lý:

- Service tìm attendance chưa `clockOut` của hôm nay.
- Tự tính `totalMinutes` dựa trên `clockIn` và thời điểm hiện tại.

### Lỗi thường gặp

| HTTP | errorCode           | message           |
| ---- | ------------------- | ----------------- |
| 404  | `HR_NOT_CLOCKED_IN` | `HR.NotClockedIn` |

---

## 24.3 Danh sách attendance

### GET /hr/attendance

Query schema:

| Trường   | Kiểu     | Bắt buộc | Ràng buộc   |
| -------- | -------- | -------- | ----------- |
| `shopId` | `number` | Không    | integer > 0 |
| `month`  | `number` | Không    | 1..12       |
| `year`   | `number` | Không    | >= 2020     |

**HTTP 200** - `General.Ok`

> Nếu có `month`, service lọc theo khoảng `[tháng hiện tại, tháng kế tiếp)`.

---

## 24.4 Báo cáo attendance theo tháng

### GET /hr/attendance/report

Query schema:

| Trường   | Kiểu     | Bắt buộc | Ràng buộc                     |
| -------- | -------- | -------- | ----------------------------- |
| `shopId` | `number` | Có       | integer > 0                   |
| `month`  | `number` | Có       | 1..12                         |
| `year`   | `number` | Không    | >= 2020, default năm hiện tại |

**HTTP 200** - `General.Ok`

Service trả danh sách attendance trong tháng (kèm thông tin user), không phải object tổng hợp KPI.

---

## 24.5 Quản lý ca làm việc

### POST /hr/shifts

**HTTP 201** - `General.Created`

Nội dung yêu cầu:

| Trường      | Kiểu     | Bắt buộc | Ràng buộc           |
| ----------- | -------- | -------- | ------------------- |
| `userId`    | `number` | Có       | integer > 0         |
| `shopId`    | `number` | Có       | integer > 0         |
| `date`      | `string` | Có       | format `YYYY-MM-DD` |
| `startTime` | `string` | Có       | format `HH:mm`      |
| `endTime`   | `string` | Có       | format `HH:mm`      |
| `note`      | `string` | Không    | max 500             |

### GET /hr/shifts

**HTTP 200** - `General.Ok`

Query params:

- `shopId` (optional)
- `userId` (optional)
- `date` (optional)

---

## 24.6 Ví dụ phản hồi

```json
{
  "success": true,
  "statusCode": 200,
  "message": "General.Ok",
  "data": [
    {
      "id": 10,
      "userId": 5,
      "shopId": 1,
      "clockIn": "2026-03-20T01:00:00.000Z",
      "clockOut": "2026-03-20T10:00:00.000Z",
      "clockInMethod": "MANUAL",
      "clockOutMethod": "PIN",
      "totalMinutes": 540
    }
  ]
}
```
