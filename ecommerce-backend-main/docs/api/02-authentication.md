# API Xác thực (Authentication)

Quản lý đăng ký, đăng nhập, OAuth, OTP, xác thực hai yếu tố (2FA) và đăng nhập bằng số điện thoại.

---

## 2.1 Đăng ký tài khoản

|                |                                                                                                                                                                                                                                                                   |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API**   | `POST /auth/register`                                                                                                                                                                                                                                             |
| **Xác thực**   | Công khai                                                                                                                                                                                                                                                         |
| **Rate Limit** | `STRICT` (5 req/phút)                                                                                                                                                                                                                                             |
| **Mô tả**      | Đăng ký tài khoản mới. Yêu cầu mã OTP đã xác thực trước đó (loại `REGISTER`). Nếu cung cấp số điện thoại và tồn tại tài khoản phone-only (tạo từ POS offline) có cùng SĐT, dữ liệu placeholder (đơn hàng, giỏ hàng, đánh giá) tự động được gộp vào tài khoản mới. |

**Nội dung yêu cầu**

| Trường            | Kiểu     | Bắt buộc | Mô tả                                                                                |
| ----------------- | -------- | -------- | ------------------------------------------------------------------------------------ |
| `name`            | `string` | Có       | Tên hiển thị (1–100 ký tự)                                                           |
| `email`           | `string` | Có       | Email hợp lệ (tự động trim, lowercase)                                               |
| `password`        | `string` | Có       | Mật khẩu mạnh (≥8 ký tự, gồm chữ hoa, chữ thường, số, ký tự đặc biệt)                |
| `confirmPassword` | `string` | Có       | Phải trùng với `password`                                                            |
| `phoneNumber`     | `string` | Không    | SĐT Việt Nam (`0xxxxxxxxx`) hoặc quốc tế (`+84xxxxxxxxx`); chuỗi rỗng = không có SĐT |
| `code`            | `string` | Có       | Mã OTP 6 chữ số nhận qua email                                                       |

**Phản hồi** `201 Created` — `Auth.RegisterSuccess`

```json
{
  "data": {
    "id": 1,
    "email": "user@example.com",
    "name": "Nguyen Van A",
    "phoneNumber": "0812345678",
    "avatar": null,
    "status": "ACTIVE",
    "createdAt": "2026-02-27T10:00:00.000Z",
    "updatedAt": "2026-02-27T10:00:00.000Z"
  }
}
```

**Mã lỗi**

| Mã lỗi                      | Status | Mô tả                 |
| --------------------------- | ------ | --------------------- |
| `AUTH_EMAIL_ALREADY_EXISTS` | 422    | Email đã được đăng ký |
| `AUTH_INVALID_OTP`          | 422    | Mã OTP không hợp lệ   |
| `AUTH_OTP_EXPIRED`          | 422    | Mã OTP đã hết hạn     |

---

## 2.2 Gửi OTP qua Email

|                |                                                                                                              |
| -------------- | ------------------------------------------------------------------------------------------------------------ |
| **Đường dẫn API**   | `POST /auth/otp`                                                                                             |
| **Xác thực**   | Công khai                                                                                                    |
| **Rate Limit** | `OTP` (3 req/phút)                                                                                           |
| **Mô tả**      | Gửi mã OTP 6 chữ số đến email. Dùng cho đăng ký, quên mật khẩu, backup 2FA, tắt 2FA. OTP có hiệu lực 5 phút. |

**Nội dung yêu cầu**

| Trường  | Kiểu     | Bắt buộc | Mô tả                                                            |
| ------- | -------- | -------- | ---------------------------------------------------------------- |
| `email` | `string` | Có       | Email nhận OTP                                                   |
| `type`  | `enum`   | Có       | Một trong: `REGISTER`, `FORGOT_PASSWORD`, `LOGIN`, `DISABLE_2FA` |

> **Lưu ý**: Loại `PHONE_LOGIN` không hỗ trợ ở endpoint này — dùng `POST /auth/phone/send-otp`.

**Phản hồi** `200 OK` — `Auth.OtpSent`

```json
{
  "data": { "message": "Auth.OtpSent" }
}
```

**Mã lỗi**

| Mã lỗi                      | Status | Mô tả                                       |
| --------------------------- | ------ | ------------------------------------------- |
| `AUTH_EMAIL_ALREADY_EXISTS` | 422    | Email đã tồn tại (khi type = `REGISTER`)    |
| `AUTH_INVALID_CREDENTIALS`  | 401    | Email không tồn tại (khi type ≠ `REGISTER`) |
| `AUTH_ACCOUNT_DISABLED`     | 403    | Tài khoản đã bị khóa                        |
| `AUTH_EMAIL_SEND_FAILED`    | 400    | Gửi email thất bại                          |

---

## 2.3 Đăng nhập

|                |                                                                                                                                                             |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API**   | `POST /auth/login`                                                                                                                                          |
| **Xác thực**   | Công khai                                                                                                                                                   |
| **Rate Limit** | `STRICT` (5 req/phút)                                                                                                                                       |
| **Mô tả**      | Đăng nhập bằng email và mật khẩu. Trả về cặp JWT access + refresh token. Hỗ trợ 2FA qua TOTP. Tài khoản bị khóa sau 5 lần thất bại liên tiếp trong 15 phút. |

**Nội dung yêu cầu**

| Trường     | Kiểu     | Bắt buộc | Mô tả                                      |
| ---------- | -------- | -------- | ------------------------------------------ |
| `email`    | `string` | Có       | Email người dùng                           |
| `password` | `string` | Có       | Mật khẩu                                   |
| `totpCode` | `string` | Không    | Mã TOTP 6 chữ số từ ứng dụng Authenticator |
| `code`     | `string` | Không    | Mã OTP backup 6 chữ số (gửi qua email)     |

> **Ràng buộc**: Không được cung cấp cả `totpCode` và `code` cùng lúc.

**Header tự động trích xuất**

| Header                          | Mô tả              |
| ------------------------------- | ------------------ |
| `User-Agent`                    | Nhận diện thiết bị |
| `X-Real-IP` / `X-Forwarded-For` | IP client          |

**Phản hồi** `200 OK` — `Auth.LoginSuccess`

```json
{
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

**Mã lỗi**

| Mã lỗi                     | Status | Mô tả                                         |
| -------------------------- | ------ | --------------------------------------------- |
| `AUTH_INVALID_CREDENTIALS` | 401    | Sai email hoặc mật khẩu                       |
| `AUTH_ACCOUNT_DISABLED`    | 403    | Tài khoản bị khóa hoặc chưa kích hoạt         |
| `AUTH_ACCOUNT_LOCKED_OUT`  | 429    | Tài khoản tạm khóa do đăng nhập sai quá nhiều |
| `AUTH_2FA_CODE_REQUIRED`   | 400    | Đã bật 2FA nhưng không cung cấp mã            |
| `AUTH_INVALID_TOTP`        | 422    | Mã TOTP không hợp lệ                          |

---

## 2.4 Làm mới Token

|                |                                                                                                      |
| -------------- | ---------------------------------------------------------------------------------------------------- |
| **Đường dẫn API**   | `POST /auth/refresh-token`                                                                           |
| **Xác thực**   | Công khai                                                                                            |
| **Rate Limit** | `STANDARD` (10 req/phút)                                                                             |
| **Mô tả**      | Cấp cặp access + refresh token mới bằng refresh token hợp lệ. Token cũ bị thu hồi (xoay vòng token). |

**Nội dung yêu cầu**

| Trường         | Kiểu     | Bắt buộc | Mô tả                  |
| -------------- | -------- | -------- | ---------------------- |
| `refreshToken` | `string` | Có       | Refresh token hiện tại |

**Phản hồi** `200 OK` — `Auth.RefreshTokenSuccess`

```json
{
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

**Mã lỗi**

| Mã lỗi                       | Status | Mô tả                                          |
| ---------------------------- | ------ | ---------------------------------------------- |
| `AUTH_REFRESH_TOKEN_REVOKED` | 401    | Token không hợp lệ, hết hạn hoặc đã bị thu hồi |
| `AUTH_ACCOUNT_DISABLED`      | 403    | Tài khoản bị khóa, chưa kích hoạt hoặc đã xóa  |

---

## 2.5 Đăng xuất

|              |                                                                                                                                  |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `POST /auth/logout`                                                                                                              |
| **Xác thực** | Bearer Token                                                                                                                     |
| **Mô tả**    | Thu hồi refresh token và vô hiệu hóa thiết bị liên kết. Idempotent — trả về thành công ngay cả khi token đã bị thu hồi trước đó. |

**Nội dung yêu cầu**

| Trường         | Kiểu     | Bắt buộc | Mô tả                     |
| -------------- | -------- | -------- | ------------------------- |
| `refreshToken` | `string` | Có       | Refresh token cần thu hồi |

**Phản hồi** `200 OK` — `Auth.LogoutSuccess`

```json
{
  "data": { "message": "Auth.LogoutSuccess" }
}
```

---

## 2.6 Quên mật khẩu

|                |                                                                                                                    |
| -------------- | ------------------------------------------------------------------------------------------------------------------ |
| **Đường dẫn API**   | `POST /auth/forgot-password`                                                                                       |
| **Xác thực**   | Công khai                                                                                                          |
| **Rate Limit** | `STRICT` (5 req/phút)                                                                                              |
| **Mô tả**      | Đặt lại mật khẩu bằng mã OTP (loại `FORGOT_PASSWORD`). Tất cả phiên đăng nhập hiện tại bị thu hồi sau khi đặt lại. |

**Nội dung yêu cầu**

| Trường               | Kiểu     | Bắt buộc | Mô tả                        |
| -------------------- | -------- | -------- | ---------------------------- |
| `email`              | `string` | Có       | Email tài khoản              |
| `code`               | `string` | Có       | Mã OTP 6 chữ số              |
| `newPassword`        | `string` | Có       | Mật khẩu mới (mật khẩu mạnh) |
| `confirmNewPassword` | `string` | Có       | Phải trùng với `newPassword` |

**Phản hồi** `200 OK` — `Auth.PasswordResetSuccess`

```json
{
  "data": { "message": "Auth.PasswordResetSuccess" }
}
```

**Mã lỗi**

| Mã lỗi                     | Status | Mô tả               |
| -------------------------- | ------ | ------------------- |
| `AUTH_INVALID_CREDENTIALS` | 401    | Email không tồn tại |
| `AUTH_INVALID_OTP`         | 422    | Mã OTP không hợp lệ |
| `AUTH_OTP_EXPIRED`         | 422    | Mã OTP đã hết hạn   |

---

## 2.7 Bật xác thực hai yếu tố (2FA)

|                |                                                                                                                               |
| -------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API**   | `POST /auth/2fa/setup`                                                                                                        |
| **Xác thực**   | Bearer Token                                                                                                                  |
| **Rate Limit** | `STRICT` (5 req/phút)                                                                                                         |
| **Mô tả**      | Tạo secret TOTP và URL QR code để bật 2FA. Người dùng quét QR bằng ứng dụng Authenticator (Google Authenticator, Authy, ...). |

**Nội dung yêu cầu**: Rỗng (`{}`)

**Phản hồi** `200 OK` — `Auth.TwoFactorSetupSuccess`

```json
{
  "data": {
    "secret": "JBSWY3DPEHPK3PXP",
    "url": "otpauth://totp/EcommerceApp:user@example.com?secret=JBSWY3DPEHPK3PXP&issuer=EcommerceApp"
  }
}
```

| Trường   | Kiểu     | Mô tả                                              |
| -------- | -------- | -------------------------------------------------- |
| `secret` | `string` | TOTP secret (nhập thủ công nếu không quét QR được) |
| `url`    | `string` | URL otpauth:// để tạo QR code                      |

**Mã lỗi**

| Mã lỗi                      | Status | Mô tả                    |
| --------------------------- | ------ | ------------------------ |
| `AUTH_INVALID_CREDENTIALS`  | 401    | Người dùng không tồn tại |
| `AUTH_TOTP_ALREADY_ENABLED` | 400    | 2FA đã được bật trước đó |

---

## 2.8 Tắt xác thực hai yếu tố (2FA)

|                |                                                                 |
| -------------- | --------------------------------------------------------------- |
| **Đường dẫn API**   | `POST /auth/2fa/disable`                                        |
| **Xác thực**   | Bearer Token                                                    |
| **Rate Limit** | `STRICT` (5 req/phút)                                           |
| **Mô tả**      | Tắt 2FA. Cần xác minh bằng mã TOTP hiện tại hoặc mã OTP backup. |

**Nội dung yêu cầu**

| Trường     | Kiểu     | Bắt buộc  | Mô tả                                      |
| ---------- | -------- | --------- | ------------------------------------------ |
| `totpCode` | `string` | Điều kiện | Mã TOTP 6 chữ số từ ứng dụng Authenticator |
| `code`     | `string` | Điều kiện | Mã OTP backup 6 chữ số (gửi qua email)     |

> **Ràng buộc**: Phải cung cấp đúng 1 trong 2 (`totpCode` hoặc `code`).

**Phản hồi** `200 OK` — `Auth.TwoFactorDisabledSuccess`

```json
{
  "data": { "message": "Auth.TwoFactorDisabledSuccess" }
}
```

**Mã lỗi**

| Mã lỗi                   | Status | Mô tả                      |
| ------------------------ | ------ | -------------------------- |
| `AUTH_TOTP_NOT_ENABLED`  | 400    | 2FA chưa được bật          |
| `AUTH_INVALID_TOTP`      | 422    | Mã TOTP không hợp lệ       |
| `AUTH_2FA_CODE_REQUIRED` | 400    | Không cung cấp mã xác minh |

---

## 2.9 Đăng nhập Google OAuth

|              |                                                                                                                                                                                                                                                                                                      |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Khởi tạo** | `GET /auth/google`                                                                                                                                                                                                                                                                                   |
| **Callback** | `GET /auth/google/callback`                                                                                                                                                                                                                                                                          |
| **Xác thực** | Công khai                                                                                                                                                                                                                                                                                            |
| **Mô tả**    | Đăng nhập OAuth 2.0 với Google. Chuyển hướng đến trang đồng ý Google, sau đó quay lại URI redirect đã cấu hình kèm token hoặc mã lỗi. Nếu người dùng chưa tồn tại, tài khoản mới được tạo tự động. Nếu email đã tồn tại, tài khoản Google được liên kết. Người dùng INACTIVE được tự động kích hoạt. |

**Redirect khi thành công**

```
{GOOGLE_CLIENT_REDIRECT_URI}?accessToken={jwt}&refreshToken={jwt}
```

**Redirect khi lỗi**

```
{GOOGLE_CLIENT_REDIRECT_URI}?errorCode=AUTH_GOOGLE_AUTH_FAILED
```

---

## 2.10 Đăng nhập Facebook OAuth

|              |                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| **Khởi tạo** | `GET /auth/facebook`                                                                                                            |
| **Callback** | `GET /auth/facebook/callback`                                                                                                   |
| **Xác thực** | Công khai                                                                                                                       |
| **Mô tả**    | Đăng nhập OAuth 2.0 với Facebook. Luồng tương tự Google OAuth. Nếu provider không trả về email, hệ thống tạo email placeholder. |

**Redirect khi thành công**

```
{FACEBOOK_CLIENT_REDIRECT_URI}?accessToken={jwt}&refreshToken={jwt}
```

**Redirect khi lỗi**

```
{FACEBOOK_CLIENT_REDIRECT_URI}?errorCode=AUTH_FACEBOOK_AUTH_FAILED
```

---

## 2.11 Gửi OTP qua SMS (Số điện thoại)

|                |                                                                                                                                            |
| -------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| **Đường dẫn API**   | `POST /auth/phone/send-otp`                                                                                                                |
| **Xác thực**   | Công khai                                                                                                                                  |
| **Rate Limit** | `OTP` (3 req/phút)                                                                                                                         |
| **Mô tả**      | Gửi mã OTP 6 chữ số đến số điện thoại qua Twilio SMS. Ở chế độ dev (Twilio chưa cấu hình), OTP được in ra console. OTP có hiệu lực 5 phút. |

**Nội dung yêu cầu**

| Trường        | Kiểu     | Bắt buộc | Mô tả                                                     |
| ------------- | -------- | -------- | --------------------------------------------------------- |
| `phoneNumber` | `string` | Có       | SĐT Việt Nam (`0xxxxxxxxx`) hoặc quốc tế (`+84xxxxxxxxx`) |

**Phản hồi** `200 OK` — `Auth.PhoneOtpSent`

```json
{
  "data": { "message": "Auth.PhoneOtpSent" }
}
```

**Mã lỗi**

| Mã lỗi                 | Status | Mô tả            |
| ---------------------- | ------ | ---------------- |
| `AUTH_SMS_SEND_FAILED` | 400    | Gửi SMS thất bại |

---

## 2.12 Đăng nhập bằng số điện thoại

|                |                                                                                                                                                                                                                                                                                                                        |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API**   | `POST /auth/phone/login`                                                                                                                                                                                                                                                                                               |
| **Xác thực**   | Công khai                                                                                                                                                                                                                                                                                                              |
| **Rate Limit** | `STRICT` (5 req/phút)                                                                                                                                                                                                                                                                                                  |
| **Mô tả**      | Đăng nhập bằng SĐT + mã OTP. Nếu chưa có tài khoản cho SĐT này, tài khoản mới được tạo tự động. Nếu tồn tại cả tài khoản email thật và tài khoản phone-only placeholder cùng SĐT, dữ liệu placeholder (đơn hàng, giỏ hàng, đánh giá, thiết bị) được gộp vào tài khoản thật. Tài khoản INACTIVE được tự động kích hoạt. |

**Nội dung yêu cầu**

| Trường        | Kiểu     | Bắt buộc | Mô tả                                                     |
| ------------- | -------- | -------- | --------------------------------------------------------- |
| `phoneNumber` | `string` | Có       | SĐT Việt Nam (`0xxxxxxxxx`) hoặc quốc tế (`+84xxxxxxxxx`) |
| `code`        | `string` | Có       | Mã OTP 6 chữ số                                           |

**Header tự động trích xuất**

| Header                          | Mô tả              |
| ------------------------------- | ------------------ |
| `User-Agent`                    | Nhận diện thiết bị |
| `X-Real-IP` / `X-Forwarded-For` | IP client          |

**Phản hồi** `200 OK` — `Auth.PhoneLoginSuccess`

```json
{
  "data": {
    "accessToken": "eyJhbGciOiJIUzI1NiIs...",
    "refreshToken": "eyJhbGciOiJIUzI1NiIs..."
  }
}
```

**Mã lỗi**

| Mã lỗi                    | Status | Mô tả                                   |
| ------------------------- | ------ | --------------------------------------- |
| `AUTH_INVALID_OTP`        | 422    | Mã OTP không hợp lệ                     |
| `AUTH_OTP_EXPIRED`        | 422    | Mã OTP đã hết hạn                       |
| `AUTH_ACCOUNT_LOCKED_OUT` | 429    | Tài khoản tạm khóa do sai OTP quá nhiều |
| `AUTH_ACCOUNT_DISABLED`   | 403    | Tài khoản đã bị khóa                    |

---

## Bảng mã lỗi Auth

| Mã lỗi                       | Status | Message Key                       | Mô tả                          |
| ---------------------------- | ------ | --------------------------------- | ------------------------------ |
| `AUTH_INVALID_CREDENTIALS`   | 401    | `Auth.InvalidCredentials`         | Sai email hoặc mật khẩu        |
| `AUTH_REFRESH_TOKEN_REVOKED` | 401    | `Auth.RefreshTokenRevoked`        | Refresh token đã bị thu hồi    |
| `AUTH_ACCOUNT_DISABLED`      | 403    | `Auth.AccountDisabled`            | Tài khoản bị khóa              |
| `AUTH_ACCOUNT_LOCKED_OUT`    | 429    | `Auth.AccountLockedOut`           | Tạm khóa do sai quá nhiều      |
| `AUTH_FORBIDDEN_RESOURCE`    | 403    | `Auth.ForbiddenResource`          | Không có quyền truy cập        |
| `AUTH_EMAIL_ALREADY_EXISTS`  | 422    | `Auth.EmailAlreadyExists`         | Email đã tồn tại               |
| `AUTH_INVALID_OTP`           | 422    | `Auth.InvalidOtp`                 | Mã OTP không hợp lệ            |
| `AUTH_OTP_EXPIRED`           | 422    | `Auth.OtpExpired`                 | Mã OTP hết hạn                 |
| `AUTH_OTP_ALREADY_USED`      | 422    | `Auth.OtpAlreadyUsed`             | Mã OTP đã sử dụng              |
| `AUTH_EMAIL_SEND_FAILED`     | 400    | `Auth.EmailSendFailed`            | Gửi email thất bại             |
| `AUTH_GOOGLE_AUTH_FAILED`    | 401    | `Auth.GoogleAuthFailed`           | Xác thực Google thất bại       |
| `AUTH_FACEBOOK_AUTH_FAILED`  | 401    | `Auth.FacebookAuthFailed`         | Xác thực Facebook thất bại     |
| `AUTH_PHONE_NOT_FOUND`       | 404    | `Auth.PhoneNotFound`              | Không tìm thấy SĐT             |
| `AUTH_SMS_SEND_FAILED`       | 400    | `Auth.SmsSendFailed`              | Gửi SMS thất bại               |
| `AUTH_SOCIAL_ALREADY_LINKED` | 409    | `Auth.SocialAccountAlreadyLinked` | Tài khoản MXH đã liên kết      |
| `AUTH_PHONE_ALREADY_LINKED`  | 409    | `Auth.PhoneAlreadyLinked`         | SĐT đã liên kết tài khoản khác |
| `AUTH_TOTP_ALREADY_ENABLED`  | 400    | `Auth.TotpAlreadyEnabled`         | 2FA đã được bật                |
| `AUTH_TOTP_NOT_ENABLED`      | 400    | `Auth.TotpNotEnabled`             | 2FA chưa bật                   |
| `AUTH_2FA_CODE_REQUIRED`     | 400    | `Auth.TwoFactorCodeRequired`      | Thiếu mã 2FA                   |
| `AUTH_INVALID_TOTP`          | 422    | `Auth.InvalidTotp`                | Mã TOTP sai                    |

---

## Sơ đồ luồng xác thực

### Luồng đăng ký bằng Email

```
Client                          Server
  │                               │
  ├── POST /auth/otp ────────────►│  (type: REGISTER)
  │◄── 200 Đã gửi OTP ───────────┤
  │                               │
  ├── POST /auth/register ───────►│  (email, password, code)
  │◄── 201 Tạo tài khoản ────────┤
  │                               │
  ├── POST /auth/login ──────────►│  (email, password)
  │◄── 200 tokens ────────────────┤
```

### Luồng đăng nhập SĐT (có gộp tài khoản)

```
Client                          Server
  │                               │
  ├── POST /auth/phone/send-otp ─►│
  │◄── 200 Đã gửi OTP (SMS) ─────┤
  │                               │
  ├── POST /auth/phone/login ────►│  (phoneNumber, code)
  │   │                           │
  │   │  1. Xác minh OTP          │
  │   │  2. Tìm user theo SĐT    │
  │   │     - Nếu user thật +     │
  │   │       placeholder → MERGE │
  │   │     - Nếu chưa có → TẠO  │
  │   │  3. Kích hoạt nếu INACTIVE│
  │   │  4. Tạo token             │
  │   │                           │
  │◄── 200 tokens ────────────────┤
```

### Luồng Social OAuth

```
Client                          Server              Provider
  │                               │                    │
  ├── GET /auth/google ──────────►│                    │
  │◄── 302 Redirect ─────────────┤                    │
  ├── (Người dùng đồng ý) ──────────────────────────►│
  │◄── 302 Callback ─────────────────────────────────┤
  │                               │◄── Profile data ──┤
  │   │                           │
  │   │  1. Kiểm tra SocialAccount│
  │   │  2. Tìm/tạo user         │
  │   │  3. Liên kết MXH         │
  │   │  4. Kích hoạt nếu INACTIVE│
  │   │  5. Tạo token            │
  │   │                           │
  │◄── 302 Redirect kèm tokens ──┤
```
