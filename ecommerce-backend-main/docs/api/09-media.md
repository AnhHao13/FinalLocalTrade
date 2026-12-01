# API Media (Upload hình ảnh & video)

Quản lý upload và lưu trữ file media (hình ảnh, video) qua **presigned URL** — client upload trực tiếp lên S3 mà không đi qua server. Hỗ trợ upload đơn lẻ, upload batch (tối đa 10 file), xác nhận upload, và xóa media.

**Base path**: `media`
**Xác thực**: Tất cả endpoint yêu cầu Bearer Token.

---

## Luồng Upload (Presigned URL Flow)

```
Client                      Server                     S3
  │                            │                        │
  ├── POST /media/presign ────►│                        │
  │                            ├── Tạo record PENDING   │
  │                            ├── Gọi S3 presign       │
  │◄── { presignedUrl, key } ──┤                        │
  │                            │                        │
  ├── PUT presignedUrl ────────┼───────────────────────►│
  │◄── 200 OK ─────────────────┼────────────────────────┤
  │                            │                        │
  ├── POST /media/confirm ────►│                        │
  │                            ├── HEAD object (verify) ─►
  │                            ├── Update → UPLOADED     │
  │◄── { media object } ──────┤                        │
```

1. Client gọi `POST /media/presign` với thông tin file → nhận presigned URL
2. Client upload file trực tiếp lên S3 bằng `PUT` request đến presigned URL
3. Client gọi `POST /media/confirm` với `key` → server xác nhận và cập nhật trạng thái

---

## Cấu hình Folder

Mỗi folder định nghĩa loại file và kích thước tối đa cho phép:

| Folder     | Loại file cho phép                         | Kích thước tối đa | Public |
| ---------- | ------------------------------------------ | ----------------- | ------ |
| `products` | JPEG, PNG, WebP, GIF, AVIF                 | 10 MB             | Có     |
| `avatars`  | JPEG, PNG, WebP                            | 5 MB              | Có     |
| `banners`  | JPEG, PNG, WebP, GIF, AVIF                 | 10 MB             | Có     |
| `blogs`    | JPEG, PNG, WebP, GIF, AVIF                 | 10 MB             | Có     |
| `reviews`  | JPEG, PNG, WebP, GIF, AVIF, MP4, MOV, WebM | 100 MB            | Có     |
| `videos`   | MP4, MOV, WebM                             | 100 MB            | Có     |

**MIME types hỗ trợ**:

- **Ảnh**: `image/jpeg`, `image/png`, `image/webp`, `image/gif`, `image/avif`
- **Video**: `video/mp4`, `video/quicktime`, `video/webm`

---

## 9.1 Tạo Presigned URL (Upload đơn)

|              |                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------ |
| **Đường dẫn API** | `POST /media/presign`                                                                                        |
| **Xác thực** | Bearer Token                                                                                                 |
| **Mô tả**    | Tạo presigned URL để client upload file trực tiếp lên S3. Đồng thời tạo record PENDING trong DB để tracking. |

**Nội dung yêu cầu**

| Trường        | Kiểu     | Bắt buộc | Mô tả                                                                       |
| ------------- | -------- | -------- | --------------------------------------------------------------------------- |
| `filename`    | `string` | Có       | Tên file gốc (có extension), 1–500 ký tự                                    |
| `folder`      | `enum`   | Có       | Folder đích: `products`, `avatars`, `banners`, `blogs`, `reviews`, `videos` |
| `contentType` | `enum`   | Có       | MIME type của file (phải thuộc danh sách cho phép của folder)               |
| `size`        | `number` | Có       | Kích thước file (bytes), số nguyên dương                                    |

**Nội dung yêu cầu ví dụ**

```json
{
  "filename": "product-photo.jpg",
  "folder": "products",
  "contentType": "image/jpeg",
  "size": 2048576
}
```

**Phản hồi** `201 Created` — `Media.PresignSuccess`

```json
{
  "data": {
    "presignedUrl": "https://bucket.s3.amazonaws.com/products/2026-02/uuid.jpg?X-Amz-...",
    "key": "products/2026-02/550e8400-e29b-41d4-a716-446655440000.jpg",
    "expiresAt": "2026-02-28T03:15:00.000Z"
  }
}
```

| Trường         | Kiểu     | Mô tả                                                     |
| -------------- | -------- | --------------------------------------------------------- |
| `presignedUrl` | `string` | URL để `PUT` file trực tiếp lên S3 (hết hạn sau ~15 phút) |
| `key`          | `string` | S3 object key — dùng để gọi `POST /media/confirm`         |
| `expiresAt`    | `string` | Thời điểm presigned URL hết hạn (ISO 8601)                |

**Mã lỗi**

| Mã lỗi                    | Status | Mô tả                                    |
| ------------------------- | ------ | ---------------------------------------- |
| `MEDIA_INVALID_FOLDER`    | 400    | Folder không hợp lệ                      |
| `MEDIA_INVALID_FILE_TYPE` | 400    | MIME type không được phép cho folder này |
| `MEDIA_FILE_TOO_LARGE`    | 400    | Kích thước file vượt quá giới hạn        |
| `MEDIA_PRESIGN_FAILED`    | 500    | Không thể tạo presigned URL (lỗi S3)     |

**Lưu ý nghiệp vụ**:

- S3 key được tạo tự động theo format: `{folder}/{YYYY-MM}/{uuid}.{ext}`
- Record PENDING được tạo trước khi presign — nếu presign thất bại, record sẽ bị xóa ngay
- Presigned URL hết hạn sau ~15 phút — client phải upload trước thời điểm đó
- Record PENDING không được xác nhận sau 24h sẽ bị cron job cleanup tự động đánh dấu FAILED

---

## 9.2 Tạo Presigned URL (Upload batch)

|              |                                                                                                                         |
| ------------ | ----------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `POST /media/presign/batch`                                                                                             |
| **Xác thực** | Bearer Token                                                                                                            |
| **Mô tả**    | Tạo presigned URL cho nhiều file cùng lúc. Hỗ trợ partial success — một số file thất bại không ảnh hưởng các file khác. |

**Nội dung yêu cầu**

| Trường  | Kiểu    | Bắt buộc | Mô tả                                                   |
| ------- | ------- | -------- | ------------------------------------------------------- |
| `files` | `array` | Có       | Mảng 1–10 objects, mỗi object có cấu trúc giống mục 9.1 |

**Nội dung yêu cầu ví dụ**

```json
{
  "files": [
    {
      "filename": "product-1.jpg",
      "folder": "products",
      "contentType": "image/jpeg",
      "size": 1024000
    },
    {
      "filename": "product-2.png",
      "folder": "products",
      "contentType": "image/png",
      "size": 2048000
    }
  ]
}
```

**Phản hồi** `201 Created` — `Media.PresignSuccess`

```json
{
  "data": {
    "results": [
      {
        "presignedUrl": "https://bucket.s3.amazonaws.com/products/2026-02/uuid1.jpg?...",
        "key": "products/2026-02/uuid1.jpg",
        "filename": "product-1.jpg",
        "expiresAt": "2026-02-28T03:15:00.000Z"
      },
      {
        "presignedUrl": "https://bucket.s3.amazonaws.com/products/2026-02/uuid2.png?...",
        "key": "products/2026-02/uuid2.png",
        "filename": "product-2.png",
        "expiresAt": "2026-02-28T03:15:00.000Z"
      }
    ]
  }
}
```

**Mã lỗi**

| Mã lỗi                    | Status | Mô tả                                           |
| ------------------------- | ------ | ----------------------------------------------- |
| `MEDIA_PRESIGN_FAILED`    | 500    | Tất cả file đều thất bại (partial success OK)   |
| `MEDIA_INVALID_FILE_TYPE` | 400    | MIME type không hợp lệ (validation từng file)   |
| `MEDIA_FILE_TOO_LARGE`    | 400    | Kích thước vượt giới hạn (validation từng file) |

**Lưu ý nghiệp vụ**:

- Sử dụng `Promise.allSettled` — nếu 3/5 file presign thành công, trả về 3 kết quả (không abort toàn bộ)
- Chỉ trả lỗi `MEDIA_PRESIGN_FAILED` khi **tất cả** file đều thất bại
- Tối đa 10 file mỗi request (validate qua Zod schema)
- Mỗi file trong batch vẫn tuân theo validation folder riêng (loại file, kích thước)

---

## 9.3 Xác nhận Upload

|              |                                                                                                                        |
| ------------ | ---------------------------------------------------------------------------------------------------------------------- |
| **Đường dẫn API** | `POST /media/confirm`                                                                                                  |
| **Xác thực** | Bearer Token                                                                                                           |
| **Mô tả**    | Xác nhận file đã upload thành công lên S3. Server kiểm tra object tồn tại, đọc metadata, cập nhật trạng thái UPLOADED. |

**Nội dung yêu cầu**

| Trường | Kiểu     | Bắt buộc | Mô tả                                                  |
| ------ | -------- | -------- | ------------------------------------------------------ |
| `key`  | `string` | Có       | S3 object key (nhận từ response presign), 1–1000 ký tự |

**Nội dung yêu cầu ví dụ**

```json
{
  "key": "products/2026-02/550e8400-e29b-41d4-a716-446655440000.jpg"
}
```

**Phản hồi** `200 OK` — `Media.ConfirmSuccess`

```json
{
  "data": {
    "id": 42,
    "url": "https://cdn.example.com/products/2026-02/uuid.jpg",
    "key": "products/2026-02/uuid.jpg",
    "type": "IMAGE",
    "status": "UPLOADED",
    "filename": "product-photo.jpg",
    "mimeType": "image/jpeg",
    "size": 2048576,
    "width": null,
    "height": null,
    "duration": null,
    "blurhash": null,
    "folder": "products",
    "isPublic": true,
    "createdById": 10,
    "createdAt": "2026-02-28T02:30:00.000Z",
    "updatedAt": "2026-02-28T02:31:00.000Z"
  }
}
```

**Mã lỗi**

| Mã lỗi                 | Status | Mô tả                                                  |
| ---------------------- | ------ | ------------------------------------------------------ |
| `MEDIA_NOT_FOUND`      | 404    | Không tìm thấy media record với key này                |
| `MEDIA_FORBIDDEN`      | 403    | Media thuộc user khác                                  |
| `MEDIA_CONFIRM_FAILED` | 400    | File không tồn tại trên S3 (chưa upload hoặc thất bại) |

**Lưu ý nghiệp vụ**:

- **Idempotent**: Nếu media đã là UPLOADED, trả về state hiện tại (không xử lý lại)
- Chỉ media có `status: PENDING` mới được confirm
- Kích thước `size` được cập nhật từ S3 `HEAD` metadata (giá trị thực tế)
- Cache danh sách media bị invalidate sau confirm

---

## 9.4 Danh sách Media

|              |                                                                                 |
| ------------ | ------------------------------------------------------------------------------- |
| **Đường dẫn API** | `GET /media`                                                                    |
| **Xác thực** | Bearer Token                                                                    |
| **Mô tả**    | Lấy danh sách media với phân trang, lọc và sắp xếp. Chỉ hiện media chưa bị xóa. |

**Query Parameters** — tuân theo chuẩn phân trang chung (xem [00-overview.md](00-overview.md))

**Trường lọc cho phép**

| Trường        | Kiểu      | Mô tả                                       | Ví dụ                               |
| ------------- | --------- | ------------------------------------------- | ----------------------------------- |
| `type`        | `enum`    | Loại media: `IMAGE`, `VIDEO`                | `filters[type][$eq]=IMAGE`          |
| `status`      | `enum`    | Trạng thái: `PENDING`, `UPLOADED`, `FAILED` | `filters[status][$eq]=UPLOADED`     |
| `folder`      | `string`  | Folder chứa media                           | `filters[folder][$eq]=products`     |
| `mimeType`    | `string`  | MIME type                                   | `filters[mimeType][$eq]=image/jpeg` |
| `isPublic`    | `boolean` | Public hay private                          | `filters[isPublic][$eq]=true`       |
| `createdById` | `number`  | ID người upload                             | `filters[createdById][$eq]=10`      |

**Trường sắp xếp cho phép**

| Trường      | Mô tả                       |
| ----------- | --------------------------- |
| `id`        | ID media                    |
| `size`      | Kích thước file             |
| `createdAt` | Ngày tạo (mặc định: `desc`) |
| `updatedAt` | Ngày cập nhật               |
| `folder`    | Tên folder                  |
| `type`      | Loại media                  |

**Ví dụ query**

```
GET /media?page=1&size=20&sort=createdAt:desc&filters[folder][$eq]=products&filters[status][$eq]=UPLOADED
GET /media?filters[type][$eq]=VIDEO&filters[createdById][$eq]=10&sort=size:desc
```

**Phản hồi** `200 OK`

```json
{
  "data": {
    "items": [
      {
        "id": 42,
        "url": "https://cdn.example.com/products/2026-02/uuid.jpg",
        "key": "products/2026-02/uuid.jpg",
        "type": "IMAGE",
        "status": "UPLOADED",
        "filename": "product-photo.jpg",
        "mimeType": "image/jpeg",
        "size": 2048576,
        "width": null,
        "height": null,
        "duration": null,
        "blurhash": null,
        "folder": "products",
        "isPublic": true,
        "createdById": 10,
        "createdAt": "2026-02-28T02:30:00.000Z",
        "updatedAt": "2026-02-28T02:31:00.000Z"
      }
    ],
    "totalItems": 50,
    "page": 1,
    "size": 20,
    "totalPages": 3,
    "hasMore": true
  }
}
```

---

## 9.5 Chi tiết Media

|              |                                                                  |
| ------------ | ---------------------------------------------------------------- |
| **Đường dẫn API** | `GET /media/:mediaId`                                            |
| **Xác thực** | Bearer Token                                                     |
| **Mô tả**    | Lấy chi tiết một media theo ID. Dữ liệu được cache (TTL 5 phút). |

**Path Parameters**

| Tham số   | Kiểu     | Mô tả                      |
| --------- | -------- | -------------------------- |
| `mediaId` | `number` | ID media (số nguyên dương) |

**Phản hồi** `200 OK`

Trả về object media đầy đủ (cấu trúc giống mục 9.3 response).

**Mã lỗi**

| Mã lỗi            | Status | Mô tả               |
| ----------------- | ------ | ------------------- |
| `MEDIA_NOT_FOUND` | 404    | Media không tồn tại |

---

## 9.6 Xóa Media

|              |                                                                                  |
| ------------ | -------------------------------------------------------------------------------- |
| **Đường dẫn API** | `DELETE /media/:mediaId`                                                         |
| **Xác thực** | Bearer Token                                                                     |
| **Mô tả**    | Xóa mềm media record trong DB và xóa file trên S3. Chỉ chủ sở hữu được phép xóa. |

**Path Parameters**

| Tham số   | Kiểu     | Mô tả    |
| --------- | -------- | -------- |
| `mediaId` | `number` | ID media |

**Phản hồi** `200 OK` — `Media.DeleteSuccess`

```json
{
  "data": { "message": "Media.DeleteSuccess" }
}
```

**Mã lỗi**

| Mã lỗi            | Status | Mô tả                       |
| ----------------- | ------ | --------------------------- |
| `MEDIA_NOT_FOUND` | 404    | Media không tồn tại         |
| `MEDIA_FORBIDDEN` | 403    | Không phải chủ sở hữu media |

**Lưu ý nghiệp vụ**:

- Xóa mềm (set `deletedAt`) — dữ liệu vẫn tồn tại trong DB
- Xóa DB trước (authoritative), S3 xóa best-effort (fire-and-forget)
- Nếu S3 xóa thất bại, file vẫn tồn tại trên S3 (có thể dọn thủ công)
- Cache bị invalidate sau khi xóa

---

## Bảng trường Media Response

| Trường        | Kiểu             | Mô tả                                                  |
| ------------- | ---------------- | ------------------------------------------------------ |
| `id`          | `number`         | ID media                                               |
| `url`         | `string`         | URL truy cập file (CloudFront hoặc S3)                 |
| `key`         | `string`         | S3 object key (unique)                                 |
| `type`        | `enum`           | `IMAGE` hoặc `VIDEO`                                   |
| `status`      | `enum`           | `PENDING`, `UPLOADED`, `FAILED`                        |
| `filename`    | `string`         | Tên file gốc                                           |
| `mimeType`    | `string`         | MIME type (VD: `image/jpeg`)                           |
| `size`        | `number`         | Kích thước file (bytes)                                |
| `width`       | `number \| null` | Chiều rộng ảnh (pixel) — chưa triển khai               |
| `height`      | `number \| null` | Chiều cao ảnh (pixel) — chưa triển khai                |
| `duration`    | `number \| null` | Thời lượng video (giây) — chưa triển khai              |
| `blurhash`    | `string \| null` | BlurHash placeholder — chưa triển khai                 |
| `folder`      | `string`         | Folder chứa file (`products`, `avatars`, ...)          |
| `isPublic`    | `boolean`        | File có public không (hiện tại tất cả folder đều true) |
| `createdById` | `number`         | ID người upload                                        |
| `createdAt`   | `string (ISO)`   | Ngày tạo                                               |
| `updatedAt`   | `string (ISO)`   | Ngày cập nhật gần nhất                                 |

---

## Cleanup Tự Động (Cron Job)

| Mục            | Giá trị                                                                       |
| -------------- | ----------------------------------------------------------------------------- |
| **Tần suất**   | Mỗi giờ (`EVERY_HOUR`)                                                        |
| **Ngưỡng**     | Media PENDING tạo trước 24 giờ                                                |
| **Hành vi**    | Xóa file S3 (best-effort) → cập nhật status = `FAILED` + soft-delete trong DB |
| **Batch size** | Tối đa 100 records/lần chạy                                                   |
| **S3 Delete**  | Sử dụng `DeleteObjectsCommand` (batch tối đa 1000 keys/request)               |

---

## Bảng mã lỗi Media

| Mã lỗi                    | Status | Message Key             | Mô tả                                            |
| ------------------------- | ------ | ----------------------- | ------------------------------------------------ |
| `MEDIA_NOT_FOUND`         | 404    | `Media.NotFound`        | Media không tồn tại                              |
| `MEDIA_INVALID_FILE_TYPE` | 400    | `Media.InvalidFileType` | MIME type không được phép cho folder             |
| `MEDIA_FILE_TOO_LARGE`    | 400    | `Media.FileTooLarge`    | File vượt quá kích thước tối đa                  |
| `MEDIA_TOO_MANY_FILES`    | 400    | `Media.TooManyFiles`    | Quá nhiều file trong một request                 |
| `MEDIA_UPLOAD_FAILED`     | 500    | `Media.UploadFailed`    | Upload file lên S3 thất bại                      |
| `MEDIA_INVALID_FOLDER`    | 400    | `Media.InvalidFolder`   | Folder không hợp lệ                              |
| `MEDIA_PRESIGN_FAILED`    | 500    | `Media.PresignFailed`   | Tạo presigned URL thất bại                       |
| `MEDIA_CONFIRM_FAILED`    | 400    | `Media.ConfirmFailed`   | Xác nhận upload thất bại (file không có trên S3) |
| `MEDIA_FORBIDDEN`         | 403    | `Media.Forbidden`       | Không có quyền truy cập media này                |
