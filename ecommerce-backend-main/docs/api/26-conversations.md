# 26 — Conversation & Chat API

## Tổng quan

Module nhắn tin bám theo `conversation.controller.ts`, `conversation.service.ts`, `conversation.repo.ts`.

**Base path:** `/api/conversations`

> Tất cả endpoints yêu cầu Bearer token.

---

## Conversation Types

| type             | Mô tả                                          |
| ---------------- | ---------------------------------------------- |
| `DIRECT`         | Chat 1-1 giữa 2 user                           |
| `GROUP`          | Chat nhóm nhiều người                          |
| `AI_SUPPORT`     | Chat với AI assistant (OpenAI tự động trả lời) |
| `SELLER_SUPPORT` | User nhắn với Seller của shop                  |
| `ADMIN_SUPPORT`  | Hỗ trợ từ Admin hệ thống                       |

---

## Danh sách API

### GET /conversations

Lấy danh sách hội thoại của user hiện tại.

**HTTP 200** - `General.Ok`

`data` là mảng conversation (không bọc `items/total`), mỗi conversation include:

- `participants` (kèm thông tin user: `id`, `name`, `avatar`)
- `messages` gồm 1 tin gần nhất (order `createdAt desc`, `take: 1`)

Ví dụ:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "General.Ok",
  "data": [
    {
      "id": 1,
      "type": "AI_SUPPORT",
      "title": null,
      "lastMessageAt": "2026-03-19T13:00:00.000Z",
      "participants": [
        {
          "userId": 5,
          "role": "OWNER",
          "user": { "id": 5, "name": "Nguyen Van A", "avatar": null }
        }
      ],
      "messages": [
        {
          "id": 12,
          "content": "Toi can ho tro doi hang",
          "senderId": 5,
          "createdAt": "2026-03-19T13:00:00.000Z"
        }
      ]
    }
  ]
}
```

---

### POST /conversations

Tạo hội thoại mới.

Schema request:

| Trường           | Kiểu     | Bắt buộc | Ràng buộc                                                                             |
| ---------------- | -------- | -------- | ------------------------------------------------------------------------------------- |
| `type`           | enum     | Không    | `DIRECT`, `GROUP`, `AI_SUPPORT`, `SELLER_SUPPORT`, `ADMIN_SUPPORT` (default `DIRECT`) |
| `title`          | string   | Không    | max 255                                                                               |
| `participantIds` | number[] | Không    | int dương                                                                             |

**HTTP 201** - `General.Created`

Hành vi quan trọng:

- Service tự thêm user tạo vào danh sách participant, rồi `Set` để loại trùng.
- Participant đầu tiên có role `OWNER`, các user còn lại là `MEMBER`.
- Nếu `type = AI_SUPPORT`, hệ thống tự gửi tin nhắn chào AI ngay sau khi tạo.

---

### GET /conversations/:conversationId/messages

Lấy tin nhắn phân trang, mới nhất trước.

Query schema:

| Trường  | Kiểu   | Default | Ràng buộc |
| ------- | ------ | ------- | --------- |
| `page`  | number | 1       | >= 1      |
| `limit` | number | 50      | 1..100    |

**HTTP 200** - `General.Ok`

`data` là mảng message (không bọc `items`).

Ví dụ message attachment hợp lệ:

```json
{
  "content": "Gui file",
  "attachments": [{ "url": "https://cdn.example.com/a.jpg", "type": "IMAGE" }]
}
```

---

### POST /conversations/:conversationId/messages

Gửi tin nhắn vào hội thoại.

Request schema:

| Trường        | Kiểu     | Bắt buộc | Ràng buộc                                           |
| ------------- | -------- | -------- | --------------------------------------------------- |
| `content`     | string   | Có       | 1..5000                                             |
| `attachments` | object[] | Không    | `url` hợp lệ, `type` thuộc `IMAGE`, `VIDEO`, `FILE` |

**HTTP 201** - `General.Created`

Hành vi quan trọng:

- Cập nhật `lastMessageAt` sau khi tạo message.
- Nếu conversation type là `AI_SUPPORT`, service gọi OpenAI để tạo phản hồi AI (non-blocking).
- Khi OpenAI lỗi hoặc thiếu API key, request gửi message vẫn thành công.

---

### POST /conversations/:conversationId/read

Đánh dấu trạng thái đã đọc của user trong conversation participant.

**HTTP 201** - `General.Created`

`data` trả về bản ghi `conversationParticipant` sau update (`lastReadAt` mới).

---

## Mã lỗi thường gặp

| HTTP | errorCode                      | message                       |
| ---- | ------------------------------ | ----------------------------- |
| 403  | `CONVERSATION_NOT_PARTICIPANT` | `Conversation.NotParticipant` |
| 422  | `VALIDATION_ERROR`             | `Validation.Failed`           |

`CONVERSATION_NOT_PARTICIPANT` xảy ra ở các API đọc/gửi/read khi user không thuộc conversation.
