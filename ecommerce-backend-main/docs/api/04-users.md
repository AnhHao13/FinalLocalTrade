# API Quản lý Người dùng (Users — Quản trị)

Quản trị viên CRUD người dùng trong hệ thống. Tất cả endpoint yêu cầu xác thực Bearer Token với quyền admin.

---

## 4.1 Tạo người dùng

|              |                                                                                                            |
| ------------ | ---------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `POST /users`                                                                                              |
| **Xác thực** | Bearer Token (Quản trị)                                                                                       |
| **Mô tả**    | Admin tạo người dùng mới. Vai trò (role) phải tồn tại và đang hoạt động. Mật khẩu được hash trước khi lưu. |

**Nội dung yêu cầu**

| Trường            | Kiểu             | Bắt buộc | Mô tả                                                |
| ----------------- | ---------------- | -------- | ---------------------------------------------------- |
| `email`           | `string`         | Có       | Email hợp lệ (tự động trim, lowercase)               |
| `name`            | `string`         | Có       | Tên hiển thị (1–100 ký tự)                           |
| `phoneNumber`     | `string`         | Có       | SĐT Việt Nam hoặc quốc tế; chuỗi rỗng = không có SĐT |
| `password`        | `string`         | Có       | Mật khẩu mạnh                                        |
| `confirmPassword` | `string`         | Có       | Phải trùng với `password`                            |
| `roleId`          | `number`         | Có       | ID vai trò (số dương)                                |
| `avatar`          | `string \| null` | Không    | URL ảnh đại diện                                     |

**Phản hồi** `201 Created` — `User.CreateSuccess`

```json
{
  "data": {
    "id": 5,
    "email": "newuser@example.com",
    "name": "Nguyen Van B",
    "phoneNumber": "0987654321",
    "avatar": null,
    "status": "ACTIVE",
    "roleId": 2,
    "createdById": 1,
    "updatedById": null,
    "deletedAt": null,
    "createdAt": "2026-02-28T10:00:00.000Z",
    "updatedAt": "2026-02-28T10:00:00.000Z",
    "role": {
      "id": 2,
      "name": "Client",
      "description": "Khách hàng mặc định",
      "isActive": true
    }
  }
}
```

**Mã lỗi**

| Mã lỗi                          | Status | Mô tả                                      |
| ------------------------------- | ------ | ------------------------------------------ |
| `USER_ALREADY_EXISTS`           | 409    | Email đã tồn tại                           |
| `USER_INVALID_ROLE`             | 400    | Vai trò không tồn tại hoặc không hoạt động |
| `USER_CANNOT_ASSIGN_ADMIN_ROLE` | 403    | Không thể gán vai trò Admin                |

**Lưu ý**:

- Nếu không truyền `password`, hệ thống tự động tạo mật khẩu mạnh và gửi thông tin đăng nhập qua SMS.
- Không thể gán vai trò Admin cho user mới.

---

## 4.2 Tạo nhanh khách hàng (POS Quick-create)

|              |                                                                                                                          |
| ------------ | ------------------------------------------------------------------------------------------------------------------------ |
| **Đường dẫn API** | `POST /users/quick-create`                                                                                               |
| **Xác thực** | Bearer Token (Seller / Admin)                                                                                            |
| **Mô tả**    | Tạo nhanh tài khoản khách hàng tại POS. Chỉ cần tên + SĐT. Mật khẩu tự sinh, role tự động gán Client, SMS gửi thông tin. |

**Nội dung yêu cầu**

| Trường        | Kiểu     | Bắt buộc | Mô tả                                    |
| ------------- | -------- | -------- | ---------------------------------------- |
| `name`        | `string` | Có       | Tên khách hàng (1–100 ký tự)             |
| `phoneNumber` | `string` | Có       | SĐT hợp lệ (VN / quốc tế)                |
| `dateOfBirth` | `string` | Không    | Ngày sinh (ISO 8601, ví dụ `1990-01-15`) |

**Ví dụ Request**

```json
{
  "name": "Nguyễn Văn A",
  "phoneNumber": "0912345678",
  "dateOfBirth": "1990-05-15"
}
```

**Phản hồi** `201 Created` — `User.QuickCreateSuccess`

```json
{
  "data": {
    "id": 10,
    "email": "phone_84912345678@phone.local",
    "name": "Nguyễn Văn A",
    "phoneNumber": "+84912345678",
    "avatar": null,
    "status": "ACTIVE",
    "roleId": 2,
    "createdById": 5,
    "updatedById": null,
    "deletedAt": null,
    "createdAt": "2026-02-28T10:00:00.000Z",
    "updatedAt": "2026-02-28T10:00:00.000Z",
    "role": {
      "id": 2,
      "name": "Client",
      "description": "Khách hàng mặc định",
      "isActive": true
    }
  }
}
```

**Lưu ý**:

- Email placeholder tự sinh: `phone_<E.164>@phone.local` — khách hàng có thể cập nhật email sau.
- Mật khẩu tự sinh được gửi qua SMS tới `phoneNumber`.
- Role tự động gán `Client`.

**Mã lỗi**

| Mã lỗi                      | Status | Mô tả                                   |
| --------------------------- | ------ | --------------------------------------- |
| `USER_PHONE_ALREADY_EXISTS` | 409    | SĐT đã được sử dụng                     |
| `USER_ALREADY_EXISTS`       | 409    | Email placeholder đã tồn tại (cùng SĐT) |
| `USER_INVALID_ROLE`         | 400    | Role Client không tồn tại hoặc inactive |

---

## 4.3 Danh sách người dùng (phân trang)

|              |                                                                 |
| ------------ | --------------------------------------------------------------- |
| **Đường dẫn API** | `GET /users`                                                    |
| **Xác thực** | Bearer Token (Quản trị)                                            |
| **Mô tả**    | Lấy danh sách người dùng với hỗ trợ phân trang, lọc và sắp xếp. |

**Query Parameters**

| Tham số | Kiểu     | Mô tả                                                           |
| ------- | -------- | --------------------------------------------------------------- |
| `page`  | `number` | Trang hiện tại (mặc định: `1`)                                  |
| `size`  | `number` | Số bản ghi/trang (mặc định: `10`, tối đa: `100`)                |
| `sort`  | `string` | Sắp xếp: `field:asc\|desc`, phân cách `,`. VD: `createdAt:desc` |

**Bộ lọc**: `filters[field][$operation]=value`

| Tham số                         | Mô tả                | Ví dụ                               |
| ------------------------------- | -------------------- | ----------------------------------- |
| `filters[name][$contains]`      | Tên chứa chuỗi       | `filters[name][$contains]=Nguyen`   |
| `filters[email][$contains]`     | Email chứa chuỗi     | `filters[email][$contains]=admin`   |
| `filters[status][$eq]`          | Lọc chính xác status | `filters[status][$eq]=ACTIVE`       |
| `filters[phoneNumber][$search]` | Tìm kiếm SĐT         | `filters[phoneNumber][$search]=081` |
| `filters[roleId][$eq]`          | Lọc theo role ID     | `filters[roleId][$eq]=2`            |

**Trường lọc cho phép**: `name`, `email`, `phoneNumber`, `status`, `roleId`

**Trường sắp xếp cho phép**: `id`, `name`, `email`, `status`, `createdAt`, `updatedAt`

**Ví dụ**:

```
GET /users?page=1&size=20&sort=name:asc&filters[status][$eq]=ACTIVE&filters[email][$contains]=admin
```

**Phản hồi** `200 OK`

```json
{
  "data": {
    "items": [
      {
        "id": 1,
        "email": "admin@example.com",
        "name": "Admin",
        "phoneNumber": null,
        "avatar": null,
        "status": "ACTIVE",
        "roleId": 1,
        "createdAt": "2026-02-27T10:00:00.000Z",
        "updatedAt": "2026-02-27T10:00:00.000Z",
        "role": {
          "id": 1,
          "name": "Admin",
          "description": "Quản trị viên",
          "isActive": true
        }
      }
    ],
    "totalItems": 50,
    "page": 1,
    "size": 10,
    "totalPages": 5,
    "hasMore": true
  }
}
```

---

## 4.4 Chi tiết người dùng

|              |                                                                              |
| ------------ | ---------------------------------------------------------------------------- |
| **Đường dẫn API** | `GET /users/:userId`                                                         |
| **Xác thực** | Bearer Token (Quản trị)                                                         |
| **Mô tả**    | Lấy thông tin chi tiết người dùng theo ID. Dữ liệu được cache (TTL 60 giây). |

**Path Parameters**

| Tham số  | Kiểu     | Mô tả         |
| -------- | -------- | ------------- |
| `userId` | `number` | ID người dùng |

**Phản hồi** `200 OK` — Cấu trúc giống mục 4.1

**Mã lỗi**

| Mã lỗi           | Status | Mô tả                     |
| ---------------- | ------ | ------------------------- |
| `USER_NOT_FOUND` | 404    | Không tìm thấy người dùng |

---

## 4.5 Cập nhật người dùng

|              |                                                                                                                                                                                                             |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `PATCH /users/:userId`                                                                                                                                                                                      |
| **Xác thực** | Bearer Token (Quản trị)                                                                                                                                                                                        |
| **Mô tả**    | Cập nhật thông tin người dùng. Admin không thể thay đổi vai trò của chính mình. Không thể sửa tài khoản Admin khác. Không thể gán vai trò Admin. Khi thay đổi `roleId`, vai trò mới phải tồn tại và active. |

**Path Parameters**

| Tham số  | Kiểu     | Mô tả                      |
| -------- | -------- | -------------------------- |
| `userId` | `number` | ID người dùng cần cập nhật |

**Nội dung yêu cầu** (tất cả trường đều không bắt buộc)

| Trường        | Kiểu             | Bắt buộc | Mô tả                                |
| ------------- | ---------------- | -------- | ------------------------------------ |
| `name`        | `string`         | Không    | Tên hiển thị (1–100 ký tự)           |
| `phoneNumber` | `string`         | Không    | SĐT hợp lệ                           |
| `avatar`      | `string \| null` | Không    | URL ảnh đại diện                     |
| `roleId`      | `number`         | Không    | ID vai trò mới                       |
| `status`      | `enum`           | Không    | `ACTIVE`, `INACTIVE`, hoặc `BLOCKED` |

**Phản hồi** `200 OK` — `User.UpdateSuccess`

**Mã lỗi**

| Mã lỗi                          | Status | Mô tả                                    |
| ------------------------------- | ------ | ---------------------------------------- |
| `USER_NOT_FOUND`                | 404    | Không tìm thấy người dùng                |
| `USER_ALREADY_EXISTS`           | 409    | Email đã tồn tại (nếu trùng)             |
| `USER_CANNOT_UPDATE_SELF_ROLE`  | 403    | Không thể tự đổi vai trò                 |
| `USER_INVALID_ROLE`             | 400    | Vai trò không hợp lệ                     |
| `USER_CANNOT_MODIFY_ADMIN`      | 403    | Không thể chỉnh sửa tài khoản Admin khác |
| `USER_CANNOT_ASSIGN_ADMIN_ROLE` | 403    | Không thể gán vai trò Admin              |

---

## 4.6 Xóa người dùng

|              |                                                                                                                                                                       |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `DELETE /users/:userId`                                                                                                                                               |
| **Xác thực** | Bearer Token (Quản trị)                                                                                                                                                  |
| **Mô tả**    | Xóa mềm (soft-delete) người dùng. Admin không thể tự xóa chính mình. Không thể xóa tài khoản Admin khác. Tất cả phiên đăng nhập của người dùng bị xóa đều bị thu hồi. |

**Path Parameters**

| Tham số  | Kiểu     | Mô tả                 |
| -------- | -------- | --------------------- |
| `userId` | `number` | ID người dùng cần xóa |

**Phản hồi** `200 OK` — `User.DeleteSuccess`

```json
{
  "data": { "message": "User.DeleteSuccess" }
}
```

**Mã lỗi**

| Mã lỗi                     | Status | Mô tả                              |
| -------------------------- | ------ | ---------------------------------- |
| `USER_NOT_FOUND`           | 404    | Không tìm thấy người dùng          |
| `USER_CANNOT_DELETE_SELF`  | 403    | Không thể tự xóa chính mình        |
| `USER_CANNOT_MODIFY_ADMIN` | 403    | Không thể xóa tài khoản Admin khác |

---

## Quy tắc bảo vệ Admin

| Hành động                | Quy tắc                                                           |
| ------------------------ | ----------------------------------------------------------------- |
| Tạo user (`POST /users`) | Không thể gán vai trò Admin (`USER_CANNOT_ASSIGN_ADMIN_ROLE`)     |
| Cập nhật user (`PATCH`)  | Không thể sửa user có role Admin (`USER_CANNOT_MODIFY_ADMIN`)     |
| Cập nhật roleId          | Không thể gán vai trò Admin (`USER_CANNOT_ASSIGN_ADMIN_ROLE`)     |
| Xóa user (`DELETE`)      | Không thể xóa user có role Admin (`USER_CANNOT_MODIFY_ADMIN`)     |
| Tự sửa roleId            | Không thể thay đổi vai trò chính mình (`CANNOT_UPDATE_SELF_ROLE`) |
| Tự xóa                   | Không thể tự xóa (`USER_CANNOT_DELETE_SELF`)                      |

---

## Bảng mã lỗi User

| Mã lỗi                          | Status | Message Key                  | Mô tả                         |
| ------------------------------- | ------ | ---------------------------- | ----------------------------- |
| `USER_NOT_FOUND`                | 404    | `User.NotFound`              | Không tìm thấy người dùng     |
| `USER_ALREADY_EXISTS`           | 409    | `User.AlreadyExists`         | Email đã tồn tại              |
| `USER_PHONE_ALREADY_EXISTS`     | 409    | `User.PhoneAlreadyExists`    | SĐT đã được sử dụng           |
| `USER_BLOCKED`                  | 403    | `User.Blocked`               | Tài khoản bị khóa             |
| `USER_CANNOT_DELETE_SELF`       | 403    | `User.CannotDeleteSelf`      | Không thể tự xóa              |
| `USER_CANNOT_UPDATE_SELF_ROLE`  | 403    | `User.CannotUpdateSelfRole`  | Không thể tự đổi vai trò      |
| `USER_INVALID_ROLE`             | 400    | `User.InvalidRole`           | Vai trò không hợp lệ          |
| `USER_CANNOT_MODIFY_ADMIN`      | 403    | `User.CannotModifyAdmin`     | Không thể chỉnh sửa/xóa admin |
| `USER_CANNOT_ASSIGN_ADMIN_ROLE` | 403    | `User.CannotAssignAdminRole` | Không thể gán vai trò Admin   |
