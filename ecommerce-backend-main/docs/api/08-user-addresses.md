# API Địa chỉ người dùng (User Addresses)

Quản lý địa chỉ giao hàng của người dùng đã đăng nhập. Cấu trúc địa chỉ tương thích với API GiaoHangNhanh (GHN). Mỗi người dùng có tối đa **10 địa chỉ** và luôn có đúng **1 địa chỉ mặc định**.

**Base path**: `profile/addresses`
**Xác thực**: Tất cả endpoint yêu cầu Bearer Token.

---

## 8.1 Danh sách địa chỉ

|              |                                                                                                               |
| ------------ | ------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `GET /profile/addresses`                                                                                      |
| **Xác thực** | Bearer Token                                                                                                  |
| **Mô tả**    | Lấy danh sách tất cả địa chỉ của người dùng. Địa chỉ mặc định luôn đứng đầu. Dữ liệu được cache (TTL 5 phút). |

**Phản hồi** `200 OK`

```json
{
  "data": [
    {
      "id": 1,
      "userId": 10,
      "recipientName": "Nguyễn Văn A",
      "phoneNumber": "+84812345678",
      "type": "HOME",
      "isDefault": true,
      "provinceId": 202,
      "provinceName": "Hồ Chí Minh",
      "districtId": 1444,
      "districtName": "Quận 1",
      "wardCode": "20101",
      "wardName": "Phường Bến Nghé",
      "detail": "123 Nguyễn Huệ, Tầng 5",
      "latitude": 10.7769,
      "longitude": 106.7009,
      "postalCode": "700000",
      "countryCode": "VN",
      "isVerified": false,
      "note": "Giao giờ hành chính",
      "createdAt": "2026-02-27T10:00:00.000Z",
      "updatedAt": "2026-02-27T10:00:00.000Z"
    }
  ]
}
```

---

## 8.2 Chi tiết địa chỉ

|              |                                                                                 |
| ------------ | ------------------------------------------------------------------------------- |
| **Đường dẫn API** | `GET /profile/addresses/:addressId`                                             |
| **Xác thực** | Bearer Token                                                                    |
| **Mô tả**    | Lấy chi tiết một địa chỉ theo ID. Chỉ trả về địa chỉ thuộc người dùng hiện tại. |

**Path Parameters**

| Tham số     | Kiểu     | Mô tả                        |
| ----------- | -------- | ---------------------------- |
| `addressId` | `number` | ID địa chỉ (số nguyên dương) |

**Phản hồi** `200 OK`

```json
{
  "data": {
    "id": 1,
    "userId": 10,
    "recipientName": "Nguyễn Văn A",
    "phoneNumber": "+84812345678",
    "type": "HOME",
    "isDefault": true,
    "provinceId": 202,
    "provinceName": "Hồ Chí Minh",
    "districtId": 1444,
    "districtName": "Quận 1",
    "wardCode": "20101",
    "wardName": "Phường Bến Nghé",
    "detail": "123 Nguyễn Huệ, Tầng 5",
    "latitude": 10.7769,
    "longitude": 106.7009,
    "postalCode": "700000",
    "countryCode": "VN",
    "isVerified": false,
    "note": "Giao giờ hành chính",
    "createdAt": "2026-02-27T10:00:00.000Z",
    "updatedAt": "2026-02-27T10:00:00.000Z"
  }
}
```

**Mã lỗi**

| Mã lỗi           | Status | Mô tả                 |
| ---------------- | ------ | --------------------- |
| `ADDR_NOT_FOUND` | 404    | Địa chỉ không tồn tại |

---

## 8.3 Tạo địa chỉ

|              |                                                                                                                                                                                 |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `POST /profile/addresses`                                                                                                                                                       |
| **Xác thực** | Bearer Token                                                                                                                                                                    |
| **Mô tả**    | Tạo địa chỉ mới. Địa chỉ đầu tiên tự động trở thành mặc định. Nếu `isDefault=true`, address mặc định cũ sẽ bị gỡ cờ (atomically via transaction). Tối đa 10 địa chỉ/người dùng. |

**Nội dung yêu cầu**

| Trường          | Kiểu      | Bắt buộc | Mặc định | Mô tả                                        |
| --------------- | --------- | -------- | -------- | -------------------------------------------- |
| `recipientName` | `string`  | Có       |          | Tên người nhận (1–200 ký tự, auto-trim)      |
| `phoneNumber`   | `string`  | Có       |          | SĐT người nhận (E.164, VD: `+84812345678`)   |
| `type`          | `enum`    | Không    | `HOME`   | `HOME`, `OFFICE`, `BILLING`, `OTHER`         |
| `isDefault`     | `boolean` | Không    | `false`  | Đặt làm địa chỉ mặc định                     |
| `provinceId`    | `number`  | Có       |          | GHN ProvinceID (số nguyên dương)             |
| `provinceName`  | `string`  | Có       |          | Tên tỉnh/thành (1–200 ký tự)                 |
| `districtId`    | `number`  | Có       |          | GHN DistrictID (số nguyên dương)             |
| `districtName`  | `string`  | Có       |          | Tên quận/huyện (1–200 ký tự)                 |
| `wardCode`      | `string`  | Có       |          | GHN WardCode (1–20 ký tự)                    |
| `wardName`      | `string`  | Có       |          | Tên phường/xã (1–200 ký tự)                  |
| `detail`        | `string`  | Có       |          | Số nhà, đường, tòa nhà, căn hộ (1–500 ký tự) |
| `latitude`      | `number`  | Không    |          | Vĩ độ (-90 → 90)                             |
| `longitude`     | `number`  | Không    |          | Kinh độ (-180 → 180)                         |
| `postalCode`    | `string`  | Không    |          | Mã bưu chính (tối đa 20 ký tự)               |
| `countryCode`   | `string`  | Không    | `VN`     | Mã quốc gia (tối đa 10 ký tự)                |
| `note`          | `string`  | Không    |          | Ghi chú giao hàng (tối đa 500 ký tự)         |

**Nội dung yêu cầu ví dụ**

```json
{
  "recipientName": "Nguyễn Văn A",
  "phoneNumber": "+84812345678",
  "type": "HOME",
  "isDefault": true,
  "provinceId": 202,
  "provinceName": "Hồ Chí Minh",
  "districtId": 1444,
  "districtName": "Quận 1",
  "wardCode": "20101",
  "wardName": "Phường Bến Nghé",
  "detail": "123 Nguyễn Huệ, Tầng 5",
  "latitude": 10.7769,
  "longitude": 106.7009,
  "note": "Giao giờ hành chính"
}
```

**Phản hồi** `201 Created` — `UserAddress.CreateSuccess`

```json
{
  "data": {
    "id": 1,
    "userId": 10,
    "recipientName": "Nguyễn Văn A",
    "phoneNumber": "+84812345678",
    "type": "HOME",
    "isDefault": true,
    "provinceId": 202,
    "provinceName": "Hồ Chí Minh",
    "districtId": 1444,
    "districtName": "Quận 1",
    "wardCode": "20101",
    "wardName": "Phường Bến Nghé",
    "detail": "123 Nguyễn Huệ, Tầng 5",
    "latitude": 10.7769,
    "longitude": 106.7009,
    "postalCode": null,
    "countryCode": "VN",
    "isVerified": false,
    "note": "Giao giờ hành chính",
    "createdAt": "2026-02-27T10:00:00.000Z",
    "updatedAt": "2026-02-27T10:00:00.000Z"
  }
}
```

**Mã lỗi**

| Mã lỗi               | Status | Mô tả                             |
| -------------------- | ------ | --------------------------------- |
| `ADDR_LIMIT_REACHED` | 422    | Đã đạt giới hạn tối đa 10 địa chỉ |

**Lưu ý nghiệp vụ**:

- Địa chỉ đầu tiên luôn tự động là mặc định (bất kể giá trị `isDefault`)
- Nếu `isDefault=true` và đã có address mặc định khác → dùng transaction để gỡ cờ mặc định cũ + tạo mới (atomically)
- Cache danh sách địa chỉ bị invalidate sau khi tạo

---

## 8.4 Cập nhật địa chỉ

|              |                                                                                                                                               |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `PATCH /profile/addresses/:addressId`                                                                                                         |
| **Xác thực** | Bearer Token                                                                                                                                  |
| **Mô tả**    | Cập nhật một phần thông tin địa chỉ. Chỉ gửi trường cần thay đổi. Nếu gửi `isDefault=true`, sẽ gỡ cờ mặc định các address khác (transaction). |

**Path Parameters**

| Tham số     | Kiểu     | Mô tả      |
| ----------- | -------- | ---------- |
| `addressId` | `number` | ID địa chỉ |

**Nội dung yêu cầu** — tất cả trường đều không bắt buộc (partial update, `strict` mode)

Các trường giống tạo mới (mục 8.3), tất cả đều optional.

**Nội dung yêu cầu ví dụ**

```json
{
  "recipientName": "Trần Thị B",
  "note": "Gọi trước 30 phút"
}
```

**Phản hồi** `200 OK` — `UserAddress.UpdateSuccess`

Trả về object địa chỉ đã cập nhật (cấu trúc giống mục 8.2).

**Mã lỗi**

| Mã lỗi                      | Status | Mô tả                                                                  |
| --------------------------- | ------ | ---------------------------------------------------------------------- |
| `ADDR_NOT_FOUND`            | 404    | Địa chỉ không tồn tại hoặc không thuộc người dùng                      |
| `ADDR_CANNOT_UNSET_DEFAULT` | 422    | Không thể bỏ cờ mặc định — phải đặt địa chỉ khác làm mặc định thay thế |

**Lưu ý nghiệp vụ**:

- Gửi `isDefault: false` trên address đang là mặc định → lỗi `ADDR_CANNOT_UNSET_DEFAULT`
- Gửi `isDefault: true` trên address chưa mặc định → dùng transaction gỡ cờ mặc định cũ + cập nhật
- Gửi trường không nhận diện (strict mode) → lỗi validation `422`

---

## 8.5 Đặt địa chỉ mặc định

|              |                                                                                                                      |
| ------------ | -------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `PUT /profile/addresses/:addressId/default`                                                                          |
| **Xác thực** | Bearer Token                                                                                                         |
| **Mô tả**    | Đặt một địa chỉ làm mặc định. Tự động gỡ cờ mặc định trên các address khác (atomically via transaction). Idempotent. |

**Path Parameters**

| Tham số     | Kiểu     | Mô tả      |
| ----------- | -------- | ---------- |
| `addressId` | `number` | ID địa chỉ |

**Phản hồi** `200 OK` — `UserAddress.SetDefaultSuccess`

Trả về object địa chỉ đã được đặt mặc định (cấu trúc giống mục 8.2).

**Mã lỗi**

| Mã lỗi           | Status | Mô tả                 |
| ---------------- | ------ | --------------------- |
| `ADDR_NOT_FOUND` | 404    | Địa chỉ không tồn tại |

**Lưu ý nghiệp vụ**:

- Nếu address đã là mặc định → trả về luôn (idempotent), không gọi transaction
- Sử dụng Prisma `$transaction` để đảm bảo atomicity: clear cũ → set mới

---

## 8.6 Xóa địa chỉ

|              |                                                                                                                   |
| ------------ | ----------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `DELETE /profile/addresses/:addressId`                                                                            |
| **Xác thực** | Bearer Token                                                                                                      |
| **Mô tả**    | Xóa mềm (soft-delete) một địa chỉ. Không thể xóa địa chỉ mặc định nếu còn địa chỉ khác — buộc đổi mặc định trước. |

**Path Parameters**

| Tham số     | Kiểu     | Mô tả      |
| ----------- | -------- | ---------- |
| `addressId` | `number` | ID địa chỉ |

**Phản hồi** `200 OK` — `UserAddress.DeleteSuccess`

```json
{
  "data": { "message": "UserAddress.DeleteSuccess" }
}
```

**Mã lỗi**

| Mã lỗi                       | Status | Mô tả                                                            |
| ---------------------------- | ------ | ---------------------------------------------------------------- |
| `ADDR_NOT_FOUND`             | 404    | Địa chỉ không tồn tại                                            |
| `ADDR_CANNOT_DELETE_DEFAULT` | 422    | Không thể xóa địa chỉ mặc định — đặt địa chỉ khác mặc định trước |

**Lưu ý nghiệp vụ**:

- Địa chỉ mặc định chỉ xóa được khi nó là address duy nhất còn lại
- Xóa mềm (set `deletedAt`) — dữ liệu vẫn tồn tại trong DB

---

## Bảng trường Address Response

| Trường          | Kiểu             | Mô tả                                                   |
| --------------- | ---------------- | ------------------------------------------------------- |
| `id`            | `number`         | ID địa chỉ                                              |
| `userId`        | `number`         | ID chủ sở hữu                                           |
| `recipientName` | `string`         | Tên người nhận                                          |
| `phoneNumber`   | `string`         | SĐT người nhận                                          |
| `type`          | `enum`           | `HOME`, `OFFICE`, `BILLING`, `OTHER`                    |
| `isDefault`     | `boolean`        | Là địa chỉ mặc định?                                    |
| `provinceId`    | `number`         | GHN ProvinceID                                          |
| `provinceName`  | `string`         | Tên tỉnh/thành                                          |
| `districtId`    | `number`         | GHN DistrictID                                          |
| `districtName`  | `string`         | Tên quận/huyện                                          |
| `wardCode`      | `string`         | GHN WardCode                                            |
| `wardName`      | `string`         | Tên phường/xã                                           |
| `detail`        | `string`         | Địa chỉ chi tiết (đường, tòa nhà, căn hộ)               |
| `latitude`      | `number \| null` | Vĩ độ                                                   |
| `longitude`     | `number \| null` | Kinh độ                                                 |
| `postalCode`    | `string \| null` | Mã bưu chính                                            |
| `countryCode`   | `string`         | Mã quốc gia (mặc định `VN`)                             |
| `isVerified`    | `boolean`        | Đã xác minh địa chỉ (hệ thống set, user không đổi được) |
| `note`          | `string \| null` | Ghi chú giao hàng                                       |
| `createdAt`     | `string (ISO)`   | Ngày tạo                                                |
| `updatedAt`     | `string (ISO)`   | Ngày cập nhật gần nhất                                  |

---

## Bảng mã lỗi User Address

| Mã lỗi                       | Status | Message Key                       | Mô tả                               |
| ---------------------------- | ------ | --------------------------------- | ----------------------------------- |
| `ADDR_NOT_FOUND`             | 404    | `UserAddress.NotFound`            | Địa chỉ không tồn tại               |
| `ADDR_LIMIT_REACHED`         | 422    | `UserAddress.LimitReached`        | Đạt giới hạn tối đa 10 địa chỉ      |
| `ADDR_CANNOT_DELETE_DEFAULT` | 422    | `UserAddress.CannotDeleteDefault` | Không thể xóa address mặc định      |
| `ADDR_CANNOT_UNSET_DEFAULT`  | 422    | `UserAddress.CannotUnsetDefault`  | Không thể bỏ cờ mặc định qua update |
