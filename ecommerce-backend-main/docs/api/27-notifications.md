# 27 — Notification API

## Tổng quan

Module thông báo gồm REST API và WebSocket gateway.

**Base REST:** `/api/notifications`
**WebSocket namespace:** `/notifications`

> Tất cả REST endpoints yêu cầu Bearer token.

---

## API REST

### GET /notifications

Lấy danh sách thông báo của user (mới nhất trước).

**Query Parameters:**

| Parameter | Type   | Default | Description                  |
| --------- | ------ | ------- | ---------------------------- |
| `page`    | number | 1       | Trang                        |
| `limit`   | number | 20      | Số thông báo/trang (max 100) |

**HTTP 200** - `General.Ok`

Service trả object:

- `items`: mảng notifications
- `total`: tổng số thông báo
- `unreadCount`: tổng chưa đọc

Ví dụ:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "General.Ok",
  "data": {
    "items": [
      {
        "id": 1,
        "userId": 5,
        "type": "ORDER_STATUS_CHANGED",
        "title": "Đơn hàng đã được xác nhận",
        "body": "Đơn hàng ORD-2026-001 của bạn đã được xác nhận.",
        "data": { "orderId": 123 },
        "isRead": false,
        "readAt": null,
        "createdAt": "2026-03-19T13:00:00.000Z"
      }
    ],
    "total": 15,
    "unreadCount": 3
  }
}
```

---

### PATCH /notifications/:notificationId/read

Đánh dấu 1 thông báo là đã đọc.

**HTTP 200** - `Notification.Read`

`data` là kết quả `updateMany`:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Notification.Read",
  "data": { "count": 1 }
}
```

---

### PATCH /notifications/read-all

Đánh dấu tất cả thông báo là đã đọc.

**HTTP 200** - `Notification.AllRead`

`data` là kết quả `updateMany` với số bản ghi được update.

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Notification.AllRead",
  "data": { "count": 3 }
}
```

---

### DELETE /notifications/:notificationId

Xóa thông báo.

**HTTP 200** - `Notification.Deleted`

`data` là kết quả `deleteMany`.

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Notification.Deleted",
  "data": { "count": 1 }
}
```

---

## WebSocket Integration

### Connect

```javascript
import { io } from 'socket.io-client';

const socket = io('/notifications', {
  auth: { token: 'Bearer <access_token>' },
});
```

Gateway cũng hỗ trợ lấy token từ header `Authorization: Bearer ...`.

Nếu token thiếu/invalid, socket bị disconnect ngay khi kết nối.

### Join user room

Sau khi connect, client cần join room để nhận thông báo:

```javascript
socket.emit('join-user-room', { userId: 5 });
// Response: { room: 'user:5' }
```

Lưu ý: payload `userId` không dùng để authorize. Gateway luôn dùng `userId` đã xác thực từ token.

### Listen for notifications

```javascript
socket.on('notification', (data) => {
  console.log(data);
  // {
  //   id: 1,
  //   type: 'ORDER_STATUS_CHANGED',
  //   title: 'Đơn hàng đã được xác nhận',
  //   body: '...',
  //   data: { orderId: 123 }
  // }
});
```

Server side có hàm `emitToUser(userId, event, payload)` để push event tới room `user:{userId}`.

---

## Notification Types

| type                   | Trigger                     | Mô tả                           |
| ---------------------- | --------------------------- | ------------------------------- |
| `ORDER_STATUS_CHANGED` | Khi trạng thái đơn thay đổi | Xác nhận, đang giao, đã giao... |
| `PAYMENT_SUCCESS`      | Thanh toán thành công       | Sau khi webhook xác nhận        |
| `PAYMENT_FAILED`       | Thanh toán thất bại         | Timeout hoặc lỗi gateway        |
| `NEW_MESSAGE`          | Nhận tin nhắn mới           | Chat conversation               |
| `REVIEW_RECEIVED`      | Seller nhận đánh giá        | Buyer review sản phẩm           |
| `PAYOUT_PROCESSED`     | Seller nhận tiền            | Admin xử lý payout              |
| `SYSTEM`               | Thông báo hệ thống          | Maintenance, updates...         |

Lưu ý: enum type thực tế phụ thuộc model Prisma `NotificationType` trong project; bảng trên là nhóm use-case phổ biến.
