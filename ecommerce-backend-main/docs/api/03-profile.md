# API Hồ sơ cá nhân (Profile)

Quản lý thông tin cá nhân của người dùng đã đăng nhập.

---

## 3.1 Xem hồ sơ

|              |                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `GET /profile`                                                                                                                     |
| **Xác thực** | Bearer Token                                                                                                                       |
| **Mô tả**    | Lấy thông tin hồ sơ người dùng hiện tại. Dữ liệu được cache (TTL 5 phút). Không trả về trường nhạy cảm (`password`, `totpSecret`). |

**Phản hồi** `200 OK`

```json
{
  "data": {
    "id": 1,
    "email": "user@example.com",
    "name": "Nguyen Van A",
    "phoneNumber": "0812345678",
    "avatar": "https://example.com/avatar.jpg",
    "dateOfBirth": "1995-06-15T00:00:00.000Z",
    "gender": "MALE",
    "preferredLanguageId": "vi",
    "status": "ACTIVE",
    "createdAt": "2026-02-27T10:00:00.000Z",
    "updatedAt": "2026-02-27T10:00:00.000Z",
    "role": {
      "id": 2,
      "name": "Client",
      "description": "Khách hàng mặc định",
      "isActive": true
    },
    "preferredLanguage": {
      "id": "vi",
      "name": "Tiếng Việt"
    }
  }
}
```

| Trường                | Kiểu             | Mô tả                                               |
| --------------------- | ---------------- | --------------------------------------------------- |
| `id`                  | `number`         | ID người dùng                                       |
| `email`               | `string`         | Email                                               |
| `name`                | `string`         | Tên hiển thị                                        |
| `phoneNumber`         | `string`         | Số điện thoại                                       |
| `avatar`              | `string \| null` | URL ảnh đại diện                                    |
| `dateOfBirth`         | `string \| null` | Ngày sinh (ISO 8601)                                |
| `gender`              | `enum \| null`   | `MALE`, `FEMALE`, `OTHER`                           |
| `preferredLanguageId` | `string \| null` | Mã ngôn ngữ ưa thích (VD: `vi`, `en`)               |
| `status`              | `enum`           | `ACTIVE`, `INACTIVE`, `BLOCKED`                     |
| `role`                | `object`         | Thông tin vai trò (id, name, description, isActive) |
| `preferredLanguage`   | `object \| null` | Ngôn ngữ ưa thích (id, name) — null nếu chưa chọn   |

**Mã lỗi**

| Mã lỗi              | Status | Mô tả                |
| ------------------- | ------ | -------------------- |
| `PROFILE_NOT_FOUND` | 404    | Không tìm thấy hồ sơ |

---

## 3.2 Cập nhật hồ sơ

|              |                                                                                                                                                                            |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `PATCH /profile`                                                                                                                                                           |
| **Xác thực** | Bearer Token                                                                                                                                                               |
| **Mô tả**    | Cập nhật thông tin cá nhân. Người dùng có thể thay đổi tên, ảnh đại diện, ngày sinh, giới tính, ngôn ngữ ưa thích và SĐT. Không thể tự đổi email, vai trò hoặc trạng thái. |

**Nội dung yêu cầu** (tất cả trường đều không bắt buộc)

| Trường                | Kiểu             | Bắt buộc | Mô tả                                           |
| --------------------- | ---------------- | -------- | ----------------------------------------------- |
| `name`                | `string`         | Không    | Tên hiển thị mới (1–100 ký tự)                  |
| `avatar`              | `string \| null` | Không    | URL ảnh đại diện mới                            |
| `dateOfBirth`         | `string (date)`  | Không    | Ngày sinh (ISO 8601, VD: `1995-06-15`)          |
| `gender`              | `enum \| null`   | Không    | `MALE`, `FEMALE`, `OTHER` hoặc `null` để xóa    |
| `preferredLanguageId` | `string \| null` | Không    | Mã ngôn ngữ (VD: `vi`, `en`) hoặc `null` để xóa |
| `phoneNumber`         | `string`         | Không    | SĐT (E.164, VD: `+84812345678`)                 |

**Phản hồi** `200 OK` — `Profile.UpdateSuccess`

```json
{
  "data": {
    "id": 1,
    "email": "user@example.com",
    "name": "Tên Mới",
    "phoneNumber": "0812345678",
    "avatar": "https://example.com/new-avatar.jpg",
    "dateOfBirth": "1995-06-15T00:00:00.000Z",
    "gender": "MALE",
    "preferredLanguageId": "vi",
    "status": "ACTIVE",
    "createdAt": "2026-02-27T10:00:00.000Z",
    "updatedAt": "2026-02-28T08:30:00.000Z",
    "role": {
      "id": 2,
      "name": "Client",
      "description": "Khách hàng mặc định",
      "isActive": true
    },
    "preferredLanguage": {
      "id": "vi",
      "name": "Tiếng Việt"
    }
  }
}
```

**Mã lỗi**

| Mã lỗi              | Status | Mô tả                |
| ------------------- | ------ | -------------------- |
| `PROFILE_NOT_FOUND` | 404    | Không tìm thấy hồ sơ |

---

## 3.3 Đổi mật khẩu

|              |                                                                                                                                                                                                       |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `POST /profile/change-password`                                                                                                                                                                       |
| **Xác thực** | Bearer Token                                                                                                                                                                                          |
| **Mô tả**    | Đổi mật khẩu tài khoản. Yêu cầu xác minh mật khẩu hiện tại. Mật khẩu mới phải khác mật khẩu cũ. Tất cả phiên đăng nhập (refresh token) bị thu hồi sau khi đổi — buộc đăng nhập lại trên mọi thiết bị. |

**Nội dung yêu cầu**

| Trường               | Kiểu     | Bắt buộc | Mô tả                        |
| -------------------- | -------- | -------- | ---------------------------- |
| `currentPassword`    | `string` | Có       | Mật khẩu hiện tại            |
| `newPassword`        | `string` | Có       | Mật khẩu mới (mật khẩu mạnh) |
| `confirmNewPassword` | `string` | Có       | Phải trùng với `newPassword` |

**Phản hồi** `200 OK` — `Profile.PasswordChanged`

```json
{
  "data": { "message": "Profile.PasswordChanged" }
}
```

**Mã lỗi**

| Mã lỗi                       | Status | Mô tả                              |
| ---------------------------- | ------ | ---------------------------------- |
| `PROFILE_NOT_FOUND`          | 404    | Không tìm thấy hồ sơ               |
| `PROFILE_INCORRECT_PASSWORD` | 422    | Mật khẩu hiện tại không đúng       |
| `PROFILE_SAME_PASSWORD`      | 422    | Mật khẩu mới phải khác mật khẩu cũ |

---

## Bảng mã lỗi Profile

| Mã lỗi                       | Status | Message Key                 | Mô tả                          |
| ---------------------------- | ------ | --------------------------- | ------------------------------ |
| `PROFILE_NOT_FOUND`          | 404    | `Profile.NotFound`          | Không tìm thấy hồ sơ           |
| `PROFILE_INCORRECT_PASSWORD` | 422    | `Profile.IncorrectPassword` | Mật khẩu hiện tại sai          |
| `PROFILE_SAME_PASSWORD`      | 422    | `Profile.SamePassword`      | Mật khẩu mới trùng mật khẩu cũ |
