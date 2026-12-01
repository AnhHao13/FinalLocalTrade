# API Quản lý Cửa hàng (Shop — Seller)

Người dùng đăng ký và quản lý cửa hàng (seller shop). Tất cả endpoint yêu cầu xác thực Bearer Token.

---

## 10.1 Đăng ký cửa hàng

|              |                                                                                                                                                          |
| ------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `POST /shop/register`                                                                                                                                    |
| **Xác thực** | Bearer Token                                                                                                                                             |
| **Mô tả**    | Đăng ký cửa hàng mới. Nếu user hiện tại có role Client, hệ thống tự động nâng cấp lên Seller. Tạo shop trên GHN (GiaoHangNhanh) để lấy mã điểm lấy hàng. |

**Nội dung yêu cầu**

| Trường         | Kiểu     | Bắt buộc | Mô tả                                  |
| -------------- | -------- | -------- | -------------------------------------- |
| `name`         | `string` | Có       | Tên cửa hàng (1–200 ký tự)             |
| `phoneNumber`  | `string` | Có       | SĐT cửa hàng (E.164 / VN format)       |
| `email`        | `string` | Không    | Email cửa hàng                         |
| `provinceId`   | `number` | Có       | ID tỉnh/thành phố (từ GHN master data) |
| `provinceName` | `string` | Có       | Tên tỉnh/thành phố (1–200 ký tự)       |
| `districtId`   | `number` | Có       | ID quận/huyện (từ GHN master data)     |
| `districtName` | `string` | Có       | Tên quận/huyện (1–200 ký tự)           |
| `wardCode`     | `string` | Có       | Mã phường/xã (từ GHN master data)      |
| `wardName`     | `string` | Có       | Tên phường/xã (1–200 ký tự)            |
| `detail`       | `string` | Có       | Địa chỉ chi tiết (1–500 ký tự)         |

**Ví dụ Request**

```json
{
  "name": "Shop ABC",
  "phoneNumber": "0812345678",
  "email": "shop@example.com",
  "provinceId": 202,
  "provinceName": "Hồ Chí Minh",
  "districtId": 1442,
  "districtName": "Quận 1",
  "wardCode": "20101",
  "wardName": "Phường Bến Nghé",
  "detail": "123 Nguyễn Huệ"
}
```

**Phản hồi** `201 Created` — `Shop.RegisterSuccess`

```json
{
  "data": {
    "id": 1,
    "userId": 5,
    "name": "Shop ABC",
    "phoneNumber": "+84812345678",
    "email": "shop@example.com",
    "provinceId": 202,
    "provinceName": "Hồ Chí Minh",
    "districtId": 1442,
    "districtName": "Quận 1",
    "wardCode": "20101",
    "wardName": "Phường Bến Nghé",
    "detail": "123 Nguyễn Huệ",
    "ghnShopId": 5678901,
    "isActive": true,
    "deletedAt": null,
    "createdAt": "2026-02-28T10:00:00.000Z",
    "updatedAt": "2026-02-28T10:00:00.000Z"
  }
}
```

**Lưu ý**:

- Nếu GHN tạo shop thất bại, hệ thống vẫn tạo shop trong DB nhưng `ghnShopId` sẽ là `null`.
- Nếu user hiện tại là Client, role sẽ được nâng cấp lên Seller tự động.
- Admin không cần nâng cấp role.

**Mã lỗi**

| Mã lỗi                | Status | Mô tả                                 |
| --------------------- | ------ | ------------------------------------- |
| `SHOP_ALREADY_EXISTS` | 409    | User đã có cửa hàng                   |
| `SHOP_NOT_SELLER`     | 403    | Role hiện tại không hợp lệ để đăng ký |

---

## 10.2 Xem cửa hàng của tôi

|              |                                                                              |
| ------------ | ---------------------------------------------------------------------------- |
| **Đường dẫn API** | `GET /shop/me`                                                               |
| **Xác thực** | Bearer Token                                                                 |
| **Mô tả**    | Lấy thông tin cửa hàng của user hiện tại. Dữ liệu được cache (TTL 300 giây). |

**Phản hồi** `200 OK`

```json
{
  "data": {
    "id": 1,
    "userId": 5,
    "name": "Shop ABC",
    "phoneNumber": "+84812345678",
    "email": "shop@example.com",
    "provinceId": 202,
    "provinceName": "Hồ Chí Minh",
    "districtId": 1442,
    "districtName": "Quận 1",
    "wardCode": "20101",
    "wardName": "Phường Bến Nghé",
    "detail": "123 Nguyễn Huệ",
    "ghnShopId": 5678901,
    "isActive": true,
    "deletedAt": null,
    "createdAt": "2026-02-28T10:00:00.000Z",
    "updatedAt": "2026-02-28T10:00:00.000Z"
  }
}
```

**Mã lỗi**

| Mã lỗi           | Status | Mô tả                 |
| ---------------- | ------ | --------------------- |
| `SHOP_NOT_FOUND` | 404    | User chưa có cửa hàng |

---

## 10.3 Cập nhật cửa hàng

|              |                                                                                                                                    |
| ------------ | ---------------------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `PATCH /shop/me`                                                                                                                   |
| **Xác thực** | Bearer Token                                                                                                                       |
| **Mô tả**    | Cập nhật thông tin cửa hàng. Nếu thay đổi địa chỉ (provinceId, districtId, hoặc wardCode), hệ thống tạo mới shop trên GHN tự động. |

**Nội dung yêu cầu** (tất cả trường đều không bắt buộc)

| Trường         | Kiểu             | Bắt buộc | Mô tả                        |
| -------------- | ---------------- | -------- | ---------------------------- |
| `name`         | `string`         | Không    | Tên cửa hàng (1–200 ký tự)   |
| `phoneNumber`  | `string`         | Không    | SĐT cửa hàng                 |
| `email`        | `string \| null` | Không    | Email cửa hàng (null để xóa) |
| `provinceId`   | `number`         | Không    | ID tỉnh/thành phố            |
| `provinceName` | `string`         | Không    | Tên tỉnh/thành phố           |
| `districtId`   | `number`         | Không    | ID quận/huyện                |
| `districtName` | `string`         | Không    | Tên quận/huyện               |
| `wardCode`     | `string`         | Không    | Mã phường/xã                 |
| `wardName`     | `string`         | Không    | Tên phường/xã                |
| `detail`       | `string`         | Không    | Địa chỉ chi tiết             |

**Ví dụ Request** — đổi địa chỉ

```json
{
  "districtId": 1443,
  "districtName": "Quận 3",
  "wardCode": "20301",
  "wardName": "Phường 1",
  "detail": "456 Hai Bà Trưng"
}
```

**Phản hồi** `200 OK` — `Shop.UpdateSuccess`

**Lưu ý**:

- Khi thay đổi `provinceId`, `districtId` hoặc `wardCode`, hệ thống tạo mới GHN shop và cập nhật `ghnShopId`.
- Nếu GHN tạo shop mới thất bại, `ghnShopId` giữ nguyên giá trị cũ.
- Cache của shop bị invalidate sau khi cập nhật.

**Mã lỗi**

| Mã lỗi           | Status | Mô tả                 |
| ---------------- | ------ | --------------------- |
| `SHOP_NOT_FOUND` | 404    | User chưa có cửa hàng |

---

## Bảng mã lỗi Shop

| Mã lỗi                     | Status | Message Key              | Mô tả                                    |
| -------------------------- | ------ | ------------------------ | ---------------------------------------- |
| `SHOP_NOT_FOUND`           | 404    | `Shop.NotFound`          | Không tìm thấy cửa hàng                  |
| `SHOP_ALREADY_EXISTS`      | 409    | `Shop.AlreadyExists`     | User đã có cửa hàng                      |
| `SHOP_GHN_CREATION_FAILED` | 502    | `Shop.GhnCreationFailed` | Tạo shop trên GHN thất bại               |
| `SHOP_NOT_SELLER`          | 403    | `Shop.NotSeller`         | Chỉ tài khoản người bán mới quản lý shop |
| `SHOP_INACTIVE`            | 403    | `Shop.Inactive`          | Cửa hàng hiện đang ngừng hoạt động       |
