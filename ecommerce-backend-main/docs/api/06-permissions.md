# API Quản lý Quyền (Permissions — Quản trị)

Quản trị viên CRUD quyền hệ thống (permissions). Mỗi quyền đại diện cho một endpoint API cụ thể (path + HTTP method). Tất cả endpoint yêu cầu xác thực Bearer Token với quyền admin.

---

## 6.1 Tạo quyền

|              |                                                        |
| ------------ | ------------------------------------------------------ |
| **Đường dẫn API** | `POST /permissions`                                    |
| **Xác thực** | Bearer Token (Quản trị)                                   |
| **Mô tả**    | Tạo quyền mới. Tổ hợp `path` + `method` phải duy nhất. |

**Nội dung yêu cầu**

| Trường   | Kiểu     | Bắt buộc | Mô tả                                                                 |
| -------- | -------- | -------- | --------------------------------------------------------------------- |
| `name`   | `string` | Có       | Tên quyền (tối đa 500 ký tự)                                          |
| `path`   | `string` | Có       | Đường dẫn API (tối đa 1000 ký tự), VD: `/users`                       |
| `method` | `enum`   | Có       | Một trong: `GET`, `POST`, `PUT`, `DELETE`, `PATCH`, `OPTIONS`, `HEAD` |

**Phản hồi** `201 Created` — `Permission.CreateSuccess`

```json
{
  "data": {
    "id": 1,
    "name": "Xem danh sách người dùng",
    "description": "",
    "module": "",
    "path": "/users",
    "method": "GET",
    "createdById": 1,
    "updatedById": null,
    "createdAt": "2026-02-28T10:00:00.000Z",
    "updatedAt": "2026-02-28T10:00:00.000Z"
  }
}
```

**Mã lỗi**

| Mã lỗi                      | Status | Mô tả                               |
| --------------------------- | ------ | ----------------------------------- |
| `PERMISSION_ALREADY_EXISTS` | 409    | Tổ hợp `path` + `method` đã tồn tại |

---

## 6.2 Danh sách quyền (phân trang)

|              |                                                            |
| ------------ | ---------------------------------------------------------- |
| **Đường dẫn API** | `GET /permissions`                                         |
| **Xác thực** | Bearer Token (Quản trị)                                       |
| **Mô tả**    | Lấy danh sách quyền với hỗ trợ phân trang, lọc và sắp xếp. |

**Query Parameters**

| Tham số | Kiểu     | Mô tả                                                                     |
| ------- | -------- | ------------------------------------------------------------------------- |
| `page`  | `number` | Trang hiện tại (mặc định: `1`)                                            |
| `size`  | `number` | Số bản ghi/trang (mặc định: `10`, tối đa: `100`)                          |
| `sort`  | `string` | Sắp xếp: `field:asc\|desc`, phân cách `,`. VD: `path:desc,createdAt:desc` |

**Bộ lọc**: `filters[field][$operation]=value`

| Tham số                    | Mô tả                       | Ví dụ                           |
| -------------------------- | --------------------------- | ------------------------------- |
| `filters[name][$contains]` | Tên chứa chuỗi              | `filters[name][$contains]=user` |
| `filters[path][$search]`   | Tìm kiếm path (insensitive) | `filters[path][$search]=Put`    |
| `filters[method][$eq]`     | Lọc chính xác method        | `filters[method][$eq]=GET`      |

**Trường lọc cho phép**: `name`, `path`, `method`

**Trường sắp xếp cho phép**: `id`, `name`, `path`, `method`, `module`, `createdAt`, `updatedAt`

**Ví dụ**:

```
GET /permissions?page=1&size=10&sort=path:desc,createdAt:desc&filters[path][$search]=Put
```

**Phản hồi** `200 OK`

```json
{
  "data": {
    "items": [
      {
        "id": 1,
        "name": "Xem danh sách người dùng",
        "description": "",
        "module": "users",
        "path": "/users",
        "method": "GET",
        "createdById": 1,
        "updatedById": null,
        "createdAt": "2026-02-28T10:00:00.000Z",
        "updatedAt": "2026-02-28T10:00:00.000Z"
      }
    ],
    "totalItems": 20,
    "page": 1,
    "size": 10,
    "totalPages": 2,
    "hasMore": true
  }
}
```

---

## 6.3 Chi tiết quyền

|              |                                                                        |
| ------------ | ---------------------------------------------------------------------- |
| **Đường dẫn API** | `GET /permissions/:permissionId`                                       |
| **Xác thực** | Bearer Token (Quản trị)                                                   |
| **Mô tả**    | Lấy thông tin chi tiết quyền theo ID. Dữ liệu được cache (TTL 5 phút). |

**Path Parameters**

| Tham số        | Kiểu     | Mô tả    |
| -------------- | -------- | -------- |
| `permissionId` | `number` | ID quyền |

**Phản hồi** `200 OK` — Cấu trúc giống mục 6.1

**Mã lỗi**

| Mã lỗi                 | Status | Mô tả                |
| ---------------------- | ------ | -------------------- |
| `PERMISSION_NOT_FOUND` | 404    | Không tìm thấy quyền |

---

## 6.4 Cập nhật quyền

|              |                                                                                         |
| ------------ | --------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `PATCH /permissions/:permissionId`                                                      |
| **Xác thực** | Bearer Token (Quản trị)                                                                    |
| **Mô tả**    | Cập nhật thông tin quyền. Tổ hợp `path` + `method` mới không được trùng với quyền khác. |

**Path Parameters**

| Tham số        | Kiểu     | Mô tả                 |
| -------------- | -------- | --------------------- |
| `permissionId` | `number` | ID quyền cần cập nhật |

**Nội dung yêu cầu** (tất cả trường đều không bắt buộc)

| Trường        | Kiểu     | Bắt buộc | Mô tả             |
| ------------- | -------- | -------- | ----------------- |
| `name`        | `string` | Không    | Tên quyền mới     |
| `path`        | `string` | Không    | Đường dẫn API mới |
| `method`      | `enum`   | Không    | HTTP method mới   |
| `description` | `string` | Không    | Mô tả             |

**Phản hồi** `200 OK` — `Permission.UpdateSuccess`

**Mã lỗi**

| Mã lỗi                      | Status | Mô tả                               |
| --------------------------- | ------ | ----------------------------------- |
| `PERMISSION_NOT_FOUND`      | 404    | Không tìm thấy quyền                |
| `PERMISSION_ALREADY_EXISTS` | 409    | Tổ hợp `path` + `method` đã tồn tại |

---

## 6.5 Xóa quyền

|              |                                                                             |
| ------------ | --------------------------------------------------------------------------- |
| **Đường dẫn API** | `DELETE /permissions/:permissionId`                                         |
| **Xác thực** | Bearer Token (Quản trị)                                                        |
| **Mô tả**    | Xóa mềm quyền. Quyền bị xóa sẽ không còn hiệu lực trong các vai trò đã gán. |

**Path Parameters**

| Tham số        | Kiểu     | Mô tả            |
| -------------- | -------- | ---------------- |
| `permissionId` | `number` | ID quyền cần xóa |

**Phản hồi** `200 OK` — `Permission.DeleteSuccess`

```json
{
  "data": { "message": "Permission.DeleteSuccess" }
}
```

**Mã lỗi**

| Mã lỗi                 | Status | Mô tả                |
| ---------------------- | ------ | -------------------- |
| `PERMISSION_NOT_FOUND` | 404    | Không tìm thấy quyền |

---

## Bảng mã lỗi Permission

| Mã lỗi                      | Status | Message Key                | Mô tả                           |
| --------------------------- | ------ | -------------------------- | ------------------------------- |
| `PERMISSION_NOT_FOUND`      | 404    | `Permission.NotFound`      | Không tìm thấy quyền            |
| `PERMISSION_ALREADY_EXISTS` | 409    | `Permission.AlreadyExists` | Tổ hợp path + method đã tồn tại |
