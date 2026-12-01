# Tổng Quan API — Ecommerce Backend

## Thông tin chung

| Mục              | Giá trị                                                    |
| ---------------- | ---------------------------------------------------------- |
| **Base URL**     | `http://localhost:3000/api`                                |
| **Xác thực**     | Bearer Token (JWT) — trừ các endpoint đánh dấu `@IsPublic` |
| **Content-Type** | `application/json`                                         |

## Cấu trúc Response

Tất cả response đều được bọc trong envelope thống nhất:

**Response thành công:**

```json
{
  "success": true,
  "statusCode": 200,
  "message": "General.Ok",
  "data": { ... }
}
```

**Response lỗi:**

```json
{
  "success": false,
  "statusCode": 401,
  "errorCode": "AUTH_INVALID_CREDENTIALS",
  "message": "Auth.InvalidCredentials"
}
```

| Trường       | Kiểu                      | Mô tả                                                          |
| ------------ | ------------------------- | -------------------------------------------------------------- |
| `success`    | `boolean`                 | `true` nếu thành công, `false` nếu lỗi                        |
| `statusCode` | `number`                  | HTTP status code                                               |
| `message`    | `string`                  | Key i18n cho thông báo (frontend dùng để hiển thị đa ngôn ngữ) |
| `data`       | `object \| array \| null` | Dữ liệu trả về (chỉ có khi `success = true`)                  |
| `errorCode`  | `string`                  | Mã lỗi định danh (chỉ có khi `success = false`)               |

## Xác thực (Authentication)

- Mặc định tất cả endpoint yêu cầu Bearer Token trong header `Authorization`
- Endpoint công khai được đánh dấu `@IsPublic()` — không cần token
- Token hết hạn: Access Token = 15 phút, Refresh Token = 7 ngày

```
Authorization: Bearer eyJhbGciOiJIUzI1NiIs...
```

## Phân trang (Pagination)

Tất cả endpoint danh sách hỗ trợ phân trang, lọc và sắp xếp qua query parameters.

### Query Parameters

| Tham số | Kiểu     | Mặc định | Mô tả                          |
| ------- | -------- | -------- | ------------------------------ |
| `page`  | `number` | `1`      | Số trang (bắt đầu từ 1)        |
| `size`  | `number` | `10`     | Số item mỗi trang (tối đa 100) |

### Sắp xếp (Sort)

Truyền qua query parameter `sort` với định dạng `field:order`, phân cách bằng dấu phẩy.

| Tham số | Kiểu     | Mặc định         | Mô tả                                                   |
| ------- | -------- | ---------------- | ------------------------------------------------------- |
| `sort`  | `string` | `createdAt:desc` | Định dạng: `field:asc` hoặc `field:desc`, phân cách `,` |

**Ví dụ**:

```
GET /permissions?sort=path:desc,createdAt:desc
GET /users?sort=name:asc
```

### Bộ lọc (Filters)

Bộ lọc truyền qua query parameters theo định dạng: `filters[field][$operation]=value`

Mỗi module định nghĩa danh sách trường cho phép lọc riêng. Trường không cho phép sẽ bị bỏ qua.

**Các phép lọc hỗ trợ**:

| Phép lọc       | Mô tả                                 | Ví dụ                                                            |
| -------------- | ------------------------------------- | ---------------------------------------------------------------- |
| `$eq`          | Bằng (exact match)                    | `filters[status][$eq]=ACTIVE`                                    |
| `$eqi`         | Bằng (không phân biệt hoa/thường)     | `filters[name][$eqi]=admin`                                      |
| `$ne`          | Không bằng                            | `filters[status][$ne]=BLOCKED`                                   |
| `$lt` / `$lte` | Nhỏ hơn / nhỏ hơn hoặc bằng           | `filters[createdAt][$gte]=2026-01-01`                            |
| `$gt` / `$gte` | Lớn hơn / lớn hơn hoặc bằng           | `filters[id][$gt]=10`                                            |
| `$in`          | Nằm trong danh sách                   | `filters[status][$in][0]=ACTIVE&filters[status][$in][1]=BLOCKED` |
| `$notIn`       | Không nằm trong danh sách             | `filters[roleId][$notIn][0]=1`                                   |
| `$contains`    | Chứa chuỗi con                        | `filters[name][$contains]=admin`                                 |
| `$notContains` | Không chứa chuỗi con                  | `filters[email][$notContains]=test`                              |
| `$startsWith`  | Bắt đầu bằng                          | `filters[path][$startsWith]=/users`                              |
| `$endsWith`    | Kết thúc bằng                         | `filters[email][$endsWith]=@gmail.com`                           |
| `$search`      | Tìm kiếm (contains, case-insensitive) | `filters[path][$search]=Put`                                     |
| `$null`        | Giá trị null                          | `filters[avatar][$null]=true`                                    |
| `$notNull`     | Giá trị không null                    | `filters[phoneNumber][$notNull]=true`                            |

**Ví dụ đầy đủ**:

```
GET /permissions?page=1&size=10&sort=path:desc,createdAt:desc&filters[path][$search]=user&filters[method][$eq]=GET
GET /users?page=1&size=20&sort=name:asc&filters[status][$eq]=ACTIVE&filters[email][$contains]=admin
```

### Cấu trúc Response phân trang

```json
{
  "data": {
    "items": ["..."],
    "totalItems": 100,
    "page": 1,
    "size": 10,
    "totalPages": 10,
    "hasMore": true
  }
}
```

| Trường       | Kiểu      | Mô tả                          |
| ------------ | --------- | ------------------------------ |
| `items`      | `array`   | Danh sách bản ghi              |
| `totalItems` | `number`  | Tổng số bản ghi (tất cả trang) |
| `page`       | `number`  | Trang hiện tại                 |
| `size`       | `number`  | Số bản ghi mỗi trang           |
| `totalPages` | `number`  | Tổng số trang                  |
| `hasMore`    | `boolean` | Còn trang tiếp theo hay không  |

## Giới hạn tốc độ (Rate Limiting)

| Preset     | Số request | Cửa sổ thời gian | Áp dụng cho                                           |
| ---------- | ---------- | ---------------- | ----------------------------------------------------- |
| `STRICT`   | 5          | 1 phút           | Đăng ký, Đăng nhập, Quên mật khẩu, 2FA, Đăng nhập SĐT |
| `STANDARD` | 10         | 1 phút           | Làm mới token                                         |
| `OTP`      | 3          | 1 phút           | Gửi OTP (Email), Gửi OTP (SĐT)                        |
| `RELAXED`  | 30         | 1 phút           | Endpoint thông thường                                 |
| `BURST`    | 60         | 1 phút           | Endpoint đọc nhiều                                    |

## Mã lỗi chung (General Errors)

| Mã lỗi                        | Status | Message Key                 | Mô tả                     |
| ----------------------------- | ------ | --------------------------- | ------------------------- |
| `GENERAL_BAD_REQUEST`         | 400    | `General.BadRequest`        | Yêu cầu không hợp lệ      |
| `GENERAL_UNAUTHORIZED`        | 401    | `General.Unauthorized`      | Chưa xác thực             |
| `GENERAL_FORBIDDEN`           | 403    | `General.Forbidden`         | Không có quyền truy cập   |
| `GENERAL_NOT_FOUND`           | 404    | `General.NotFound`          | Không tìm thấy tài nguyên |
| `GENERAL_RATE_LIMIT_EXCEEDED` | 429    | `General.RateLimitExceeded` | Vượt quá giới hạn request |
| `GENERAL_INTERNAL_ERROR`      | 500    | `General.InternalError`     | Lỗi server nội bộ         |

## Mục lục API

| #   | Module                          | File                                                       |
| --- | ------------------------------- | ---------------------------------------------------------- |
| 0   | Tổng quan & Quy ước             | [00-overview.md](00-overview.md)                           |
| 1   | Health Check                    | [01-health-check.md](01-health-check.md)                   |
| 2   | Xác thực (Auth)                 | [02-authentication.md](02-authentication.md)               |
| 3   | Hồ sơ cá nhân (Profile)         | [03-profile.md](03-profile.md)                             |
| 4   | Quản lý người dùng (Quản trị)      | [04-users.md](04-users.md)                                 |
| 5   | Quản lý vai trò (Quản trị)         | [05-roles.md](05-roles.md)                                 |
| 6   | Quản lý quyền (Quản trị)           | [06-permissions.md](06-permissions.md)                     |
| 7   | Ngôn ngữ                        | [07-languages.md](07-languages.md)                         |
| 8   | Địa chỉ người dùng              | [08-user-addresses.md](08-user-addresses.md)               |
| 9   | Media (Upload ảnh/video)        | [09-media.md](09-media.md)                                 |
| 10  | Shop (Đăng ký & quản lý shop)  | [10-shop.md](10-shop.md)                                   |
| 11  | Địa chỉ tra cứu (Goong + GHN)  | [11-address.md](11-address.md)                             |
| 12  | Danh mục — Thương hiệu          | [12-catalog-brands.md](12-catalog-brands.md)               |
| 13  | Danh mục — Danh mục sản phẩm   | [13-catalog-categories.md](13-catalog-categories.md)       |
| 14  | Danh mục — Sản phẩm            | [14-catalog-products.md](14-catalog-products.md)           |
| 15  | Giỏ hàng (Cart)                | [15-cart.md](15-cart.md)                                   |
| 16  | Đơn hàng (Orders)              | [16-orders.md](16-orders.md)                               |
| 17  | Bán tại quầy (POS)             | [17-pos.md](17-pos.md)                                     |
| 18  | Đánh giá sản phẩm (Reviews)    | [18-reviews.md](18-reviews.md)                             |
| 19  | Thanh toán (Payments)          | [19-payments.md](19-payments.md)                           |
| 20  | AI (Gợi ý, Nội dung, Vision)   | [20-ai.md](20-ai.md)                                       |
