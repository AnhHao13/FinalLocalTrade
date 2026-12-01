# API Quản lý Vai trò (Roles — Quản trị)

Quản trị viên CRUD vai trò và gán quyền (permissions) cho vai trò. Tất cả endpoint yêu cầu xác thực Bearer Token với quyền admin.

---

## 5.1 Tạo vai trò

|              |                                             |
| ------------ | ------------------------------------------- |
| **Đường dẫn API** | `POST /roles`                               |
| **Xác thực** | Bearer Token (Quản trị)                        |
| **Mô tả**    | Tạo vai trò mới. Tên vai trò phải duy nhất. |

**Nội dung yêu cầu**

| Trường        | Kiểu     | Bắt buộc | Mô tả                          |
| ------------- | -------- | -------- | ------------------------------ |
| `name`        | `string` | Có       | Tên vai trò (tối đa 500 ký tự) |
| `description` | `string` | Có       | Mô tả vai trò                  |

**Phản hồi** `201 Created` — `Role.CreateSuccess`

```json
{
  "data": {
    "id": 3,
    "name": "Moderator",
    "description": "Người kiểm duyệt nội dung",
    "isActive": true,
    "createdById": 1,
    "updatedById": null,
    "deletedAt": null,
    "createdAt": "2026-02-28T10:00:00.000Z",
    "updatedAt": "2026-02-28T10:00:00.000Z",
    "permissions": []
  }
}
```

**Mã lỗi**

| Mã lỗi                | Status | Mô tả                  |
| --------------------- | ------ | ---------------------- |
| `ROLE_ALREADY_EXISTS` | 409    | Tên vai trò đã tồn tại |

---

## 5.2 Danh sách vai trò (phân trang)

|              |                                                              |
| ------------ | ------------------------------------------------------------ |
| **Đường dẫn API** | `GET /roles`                                                 |
| **Xác thực** | Bearer Token (Quản trị)                                         |
| **Mô tả**    | Lấy danh sách vai trò với hỗ trợ phân trang, lọc và sắp xếp. |

**Query Parameters**

| Tham số | Kiểu     | Mô tả                                                     |
| ------- | -------- | --------------------------------------------------------- |
| `page`  | `number` | Trang hiện tại (mặc định: `1`)                            |
| `size`  | `number` | Số bản ghi/trang (mặc định: `10`, tối đa: `100`)          |
| `sort`  | `string` | Sắp xếp: `field:asc\|desc`, phân cách `,`. VD: `name:asc` |

**Bộ lọc**: `filters[field][$operation]=value`

| Tham số                    | Mô tả                      | Ví dụ                          |
| -------------------------- | -------------------------- | ------------------------------ |
| `filters[name][$contains]` | Tên chứa chuỗi             | `filters[name][$contains]=Mod` |
| `filters[isActive][$eq]`   | Lọc theo trạng thái active | `filters[isActive][$eq]=true`  |

**Trường lọc cho phép**: `name`, `isActive`

**Trường sắp xếp cho phép**: `id`, `name`, `isActive`, `createdAt`, `updatedAt`

**Ví dụ**:

```
GET /roles?page=1&size=10&sort=name:asc&filters[isActive][$eq]=true
```

**Phản hồi** `200 OK`

```json
{
  "data": {
    "items": [
      {
        "id": 1,
        "name": "Admin",
        "description": "Quản trị viên hệ thống",
        "isActive": true,
        "createdById": null,
        "updatedById": null,
        "deletedAt": null,
        "createdAt": "2026-02-27T10:00:00.000Z",
        "updatedAt": "2026-02-27T10:00:00.000Z"
      }
    ],
    "totalItems": 3,
    "page": 1,
    "size": 10,
    "totalPages": 1,
    "hasMore": false
  }
}
```

---

## 5.3 Chi tiết vai trò

|              |                                                                                             |
| ------------ | ------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `GET /roles/:roleId`                                                                        |
| **Xác thực** | Bearer Token (Quản trị)                                                                        |
| **Mô tả**    | Lấy thông tin chi tiết vai trò kèm danh sách quyền đã gán. Dữ liệu được cache (TTL 5 phút). |

**Path Parameters**

| Tham số  | Kiểu     | Mô tả      |
| -------- | -------- | ---------- |
| `roleId` | `number` | ID vai trò |

**Phản hồi** `200 OK`

```json
{
  "data": {
    "id": 1,
    "name": "Admin",
    "description": "Quản trị viên hệ thống",
    "isActive": true,
    "createdById": null,
    "updatedById": null,
    "deletedAt": null,
    "createdAt": "2026-02-27T10:00:00.000Z",
    "updatedAt": "2026-02-27T10:00:00.000Z",
    "permissions": [
      {
        "id": 1,
        "name": "Quản lý người dùng",
        "description": "CRUD người dùng",
        "module": "users",
        "path": "/users",
        "method": "GET",
        "createdById": 1,
        "updatedById": null,
        "createdAt": "2026-02-27T10:00:00.000Z",
        "updatedAt": "2026-02-27T10:00:00.000Z"
      }
    ]
  }
}
```

**Mã lỗi**

| Mã lỗi           | Status | Mô tả                  |
| ---------------- | ------ | ---------------------- |
| `ROLE_NOT_FOUND` | 404    | Không tìm thấy vai trò |

---

## 5.4 Cập nhật vai trò

|              |                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `PATCH /roles/:roleId`                                                                                               |
| **Xác thực** | Bearer Token (Quản trị)                                                                                                 |
| **Mô tả**    | Cập nhật thông tin vai trò. Không thể đổi tên vai trò hệ thống (Admin, Client). Không thể vô hiệu hóa vai trò Admin. |

**Path Parameters**

| Tham số  | Kiểu     | Mô tả                   |
| -------- | -------- | ----------------------- |
| `roleId` | `number` | ID vai trò cần cập nhật |

**Nội dung yêu cầu** (tất cả trường đều không bắt buộc)

| Trường        | Kiểu      | Bắt buộc | Mô tả                |
| ------------- | --------- | -------- | -------------------- |
| `name`        | `string`  | Không    | Tên vai trò mới      |
| `description` | `string`  | Không    | Mô tả mới            |
| `isActive`    | `boolean` | Không    | Trạng thái hoạt động |

**Phản hồi** `200 OK` — `Role.UpdateSuccess`

**Mã lỗi**

| Mã lỗi                | Status | Mô tả                              |
| --------------------- | ------ | ---------------------------------- |
| `ROLE_NOT_FOUND`      | 404    | Không tìm thấy vai trò             |
| `ROLE_ALREADY_EXISTS` | 409    | Tên vai trò đã tồn tại             |
| `ROLE_IS_BASE`        | 403    | Không thể sửa/xóa vai trò hệ thống |

---

## 5.5 Xóa vai trò

|              |                                                                                                                     |
| ------------ | ------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `DELETE /roles/:roleId`                                                                                             |
| **Xác thực** | Bearer Token (Quản trị)                                                                                                |
| **Mô tả**    | Xóa mềm vai trò. Không thể xóa vai trò hệ thống (Admin, Client). Không thể xóa vai trò còn người dùng đang sử dụng. |

**Path Parameters**

| Tham số  | Kiểu     | Mô tả              |
| -------- | -------- | ------------------ |
| `roleId` | `number` | ID vai trò cần xóa |

**Phản hồi** `200 OK` — `Role.DeleteSuccess`

```json
{
  "data": { "message": "Role.DeleteSuccess" }
}
```

**Mã lỗi**

| Mã lỗi           | Status | Mô tả                               |
| ---------------- | ------ | ----------------------------------- |
| `ROLE_NOT_FOUND` | 404    | Không tìm thấy vai trò              |
| `ROLE_IS_BASE`   | 403    | Không thể xóa vai trò hệ thống      |
| `ROLE_HAS_USERS` | 409    | Vai trò còn người dùng đang sử dụng |

---

## 5.6 Gán quyền cho vai trò

|              |                                                                                                                                              |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `PUT /roles/:roleId/permissions`                                                                                                             |
| **Xác thực** | Bearer Token (Quản trị)                                                                                                                         |
| **Mô tả**    | Thay thế toàn bộ danh sách quyền của vai trò. Tất cả `permissionIds` phải tồn tại và chưa bị xóa. Quyền cũ bị gỡ, chỉ giữ lại danh sách mới. |

**Path Parameters**

| Tham số  | Kiểu     | Mô tả      |
| -------- | -------- | ---------- |
| `roleId` | `number` | ID vai trò |

**Nội dung yêu cầu**

| Trường          | Kiểu       | Bắt buộc | Mô tả                                                |
| --------------- | ---------- | -------- | ---------------------------------------------------- |
| `permissionIds` | `number[]` | Có       | Danh sách ID quyền (tối thiểu 1, mỗi ID là số dương) |

**Phản hồi** `200 OK` — `Role.PermissionsUpdated`

```json
{
  "data": {
    "id": 3,
    "name": "Moderator",
    "description": "Người kiểm duyệt nội dung",
    "isActive": true,
    "permissions": [
      {
        "id": 1,
        "name": "Xem người dùng",
        "path": "/users",
        "method": "GET",
        "...": "..."
      },
      {
        "id": 2,
        "name": "Xem đơn hàng",
        "path": "/orders",
        "method": "GET",
        "...": "..."
      }
    ]
  }
}
```

**Mã lỗi**

| Mã lỗi                      | Status | Mô tả                              |
| --------------------------- | ------ | ---------------------------------- |
| `ROLE_NOT_FOUND`            | 404    | Không tìm thấy vai trò             |
| `ROLE_PERMISSION_NOT_FOUND` | 404    | Một hoặc nhiều quyền không tồn tại |

---

## Bảng mã lỗi Role

| Mã lỗi                      | Status | Message Key               | Mô tả                                 |
| --------------------------- | ------ | ------------------------- | ------------------------------------- |
| `ROLE_NOT_FOUND`            | 404    | `Role.NotFound`           | Không tìm thấy vai trò                |
| `ROLE_ALREADY_EXISTS`       | 409    | `Role.AlreadyExists`      | Tên vai trò đã tồn tại                |
| `ROLE_IS_BASE`              | 403    | `Role.IsBaseRole`         | Vai trò hệ thống, không thể sửa/xóa   |
| `ROLE_INACTIVE`             | 403    | `Role.Inactive`           | Vai trò đã bị vô hiệu hóa             |
| `ROLE_HAS_USERS`            | 409    | `Role.HasUsers`           | Vai trò còn người dùng, không thể xóa |
| `ROLE_PERMISSION_NOT_FOUND` | 404    | `Role.PermissionNotFound` | Quyền không tồn tại                   |
