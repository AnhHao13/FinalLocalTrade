# API Quản lý Ngôn ngữ (Languages)

Quản lý ngôn ngữ hỗ trợ trong hệ thống. Endpoint xem danh sách và chi tiết là công khai; tạo/sửa/xóa yêu cầu xác thực admin.

---

## 7.1 Tạo ngôn ngữ

|              |                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `POST /languages`                                                                             |
| **Xác thực** | Bearer Token (Quản trị)                                                                          |
| **Mô tả**    | Tạo ngôn ngữ mới. Mã ngôn ngữ (`id`) phải duy nhất và tối đa 10 ký tự (VD: `vi`, `en`, `ja`). |

**Nội dung yêu cầu**

| Trường | Kiểu     | Bắt buộc | Mô tả                                         |
| ------ | -------- | -------- | --------------------------------------------- |
| `id`   | `string` | Có       | Mã ngôn ngữ (tối đa 10 ký tự), VD: `vi`, `en` |
| `name` | `string` | Có       | Tên ngôn ngữ, VD: `Tiếng Việt`, `English`     |

**Phản hồi** `201 Created` — `Language.CreateSuccess`

```json
{
  "data": {
    "id": "vi",
    "name": "Tiếng Việt",
    "createdById": 1,
    "updatedById": null,
    "deletedById": null,
    "createdAt": "2026-02-28T10:00:00.000Z",
    "updatedAt": "2026-02-28T10:00:00.000Z",
    "deletedAt": null
  }
}
```

**Mã lỗi**

| Mã lỗi                    | Status | Mô tả                  |
| ------------------------- | ------ | ---------------------- |
| `LANGUAGE_ALREADY_EXISTS` | 409    | Mã ngôn ngữ đã tồn tại |

---

## 7.2 Danh sách ngôn ngữ

|              |                                                                                                                  |
| ------------ | ---------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `GET /languages`                                                                                                 |
| **Xác thực** | Công khai                                                                                                        |
| **Mô tả**    | Lấy tất cả ngôn ngữ đang hoạt động. Dữ liệu được cache (TTL 1 giờ). Không phân trang — trả về toàn bộ danh sách. |

**Phản hồi** `200 OK`

```json
{
  "data": {
    "items": [
      {
        "id": "vi",
        "name": "Tiếng Việt",
        "createdById": 1,
        "updatedById": null,
        "deletedById": null,
        "createdAt": "2026-02-28T10:00:00.000Z",
        "updatedAt": "2026-02-28T10:00:00.000Z",
        "deletedAt": null
      },
      {
        "id": "en",
        "name": "English",
        "createdById": 1,
        "updatedById": null,
        "deletedById": null,
        "createdAt": "2026-02-28T10:00:00.000Z",
        "updatedAt": "2026-02-28T10:00:00.000Z",
        "deletedAt": null
      }
    ],
    "total": 2
  }
}
```

---

## 7.3 Chi tiết ngôn ngữ

|              |                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `GET /languages/:languageId`                                                                          |
| **Xác thực** | Công khai                                                                                             |
| **Mô tả**    | Lấy thông tin chi tiết ngôn ngữ kèm thông tin người tạo/cập nhật/xóa. Dữ liệu được cache (TTL 1 giờ). |

**Path Parameters**

| Tham số      | Kiểu     | Mô tả                        |
| ------------ | -------- | ---------------------------- |
| `languageId` | `string` | Mã ngôn ngữ (VD: `vi`, `en`) |

**Phản hồi** `200 OK`

```json
{
  "data": {
    "id": "vi",
    "name": "Tiếng Việt",
    "createdAt": "2026-02-28T10:00:00.000Z",
    "updatedAt": "2026-02-28T10:00:00.000Z",
    "deletedAt": null,
    "createdBy": {
      "id": 1,
      "name": "Admin",
      "email": "admin@example.com"
    },
    "updatedBy": null,
    "deletedBy": null
  }
}
```

**Mã lỗi**

| Mã lỗi               | Status | Mô tả                   |
| -------------------- | ------ | ----------------------- |
| `LANGUAGE_NOT_FOUND` | 404    | Không tìm thấy ngôn ngữ |

---

## 7.4 Cập nhật ngôn ngữ

|              |                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `PUT /languages/:languageId`                                                                  |
| **Xác thực** | Bearer Token (Quản trị)                                                                          |
| **Mô tả**    | Cập nhật thông tin ngôn ngữ. Chỉ có thể thay đổi tên — mã ngôn ngữ (`id`) không thể thay đổi. |

**Path Parameters**

| Tham số      | Kiểu     | Mô tả       |
| ------------ | -------- | ----------- |
| `languageId` | `string` | Mã ngôn ngữ |

**Nội dung yêu cầu**

| Trường | Kiểu     | Bắt buộc | Mô tả            |
| ------ | -------- | -------- | ---------------- |
| `name` | `string` | Có       | Tên ngôn ngữ mới |

**Phản hồi** `200 OK` — `Language.UpdateSuccess`

**Mã lỗi**

| Mã lỗi               | Status | Mô tả                   |
| -------------------- | ------ | ----------------------- |
| `LANGUAGE_NOT_FOUND` | 404    | Không tìm thấy ngôn ngữ |

---

## 7.5 Xóa ngôn ngữ

|              |                                                                   |
| ------------ | ----------------------------------------------------------------- |
| **Đường dẫn API** | `DELETE /languages/:languageId`                                   |
| **Xác thực** | Bearer Token (Quản trị)                                              |
| **Mô tả**    | Xóa cứng (hard-delete) ngôn ngữ. Không thể khôi phục sau khi xóa. |

**Path Parameters**

| Tham số      | Kiểu     | Mô tả               |
| ------------ | -------- | ------------------- |
| `languageId` | `string` | Mã ngôn ngữ cần xóa |

**Phản hồi** `200 OK` — `Language.DeleteSuccess`

```json
{
  "data": { "message": "Language.DeleteSuccess" }
}
```

**Mã lỗi**

| Mã lỗi               | Status | Mô tả                   |
| -------------------- | ------ | ----------------------- |
| `LANGUAGE_NOT_FOUND` | 404    | Không tìm thấy ngôn ngữ |

---

## Bảng mã lỗi Language

| Mã lỗi                    | Status | Message Key              | Mô tả                   |
| ------------------------- | ------ | ------------------------ | ----------------------- |
| `LANGUAGE_NOT_FOUND`      | 404    | `Language.NotFound`      | Không tìm thấy ngôn ngữ |
| `LANGUAGE_ALREADY_EXISTS` | 409    | `Language.AlreadyExists` | Mã ngôn ngữ đã tồn tại  |
