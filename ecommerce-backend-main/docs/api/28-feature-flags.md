# 28 — Feature Flag API

## Tổng quan

Hệ thống bật/tắt tính năng (feature flags) giúp Admin kiểm soát các tính năng ở cấp độ runtime mà không cần deploy lại. Frontend đọc danh sách flag để hiển thị/ẩn tính năng tương ứng.

**Base URL:** `/api`

---

## API công khai

### GET /feature-flags

Trả về trạng thái tất cả feature flags. **Không cần auth** (frontend dùng).

**HTTP 200** - `General.Ok`

`data` là object `Record<string, boolean>` được build từ bảng `feature_flags`.

Ví dụ:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "General.Ok",
  "data": {
    "PAYMENT_MOMO": true,
    "PAYMENT_VNPAY": true,
    "PAYMENT_SEPAY": false,
    "BLOG": true,
    "COUPON": true,
    "REVIEWS": true,
    "HR_ATTENDANCE": false,
    "AI_RECOMMENDATIONS": true,
    "AI_CHAT": true
  }
}
```

---

## API quản trị

### PATCH /admin/feature-flags/:key

Bật hoặc tắt một feature flag.

**Path Params:** `key` — tên flag (ví dụ: `PAYMENT_MOMO`)

**Nội dung yêu cầu:**

```json
{ "isEnabled": false }
```

**HTTP 200** - `General.Ok`

Controller không gắn `@ResponseMessage`, nên message mặc định là `General.Ok`.

Response là bản ghi `featureFlag` sau `upsert`:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "General.Ok",
  "data": {
    "key": "PAYMENT_MOMO",
    "isEnabled": false,
    "updatedAt": "2026-03-19T13:00:00.000Z"
  }
}
```

**Phản hồi `400`:**

```json
{
  "success": false,
  "statusCode": 400,
  "errorCode": "FEATURE_FLAG_INVALID_KEY",
  "message": "FeatureFlag.InvalidKey"
}
```

`404 FeatureFlag.NotFound` hiện không phát sinh trong flow update vì service dùng `upsert`.

---

## Available Feature Flags

| Key                  | Mô tả                               | Default |
| -------------------- | ----------------------------------- | ------- |
| `PAYMENT_MOMO`       | Thanh toán qua MoMo                 | `true`  |
| `PAYMENT_VNPAY`      | Thanh toán qua VNPay                | `true`  |
| `PAYMENT_SEPAY`      | Thanh toán qua SePay (chuyển khoản) | `true`  |
| `BLOG`               | Module blog/CMS                     | `true`  |
| `COUPON`             | Mã giảm giá                         | `true`  |
| `REVIEWS`            | Đánh giá sản phẩm                   | `true`  |
| `HR_ATTENDANCE`      | Chấm công nhân viên                 | `true`  |
| `AI_RECOMMENDATIONS` | Gợi ý sản phẩm bằng AI              | `true`  |
| `AI_CHAT`            | Chat hỗ trợ AI                      | `true`  |
| `QR_CODE`            | Tính năng QR code                   | `true`  |
| `SELLER_PAYOUTS`     | Thanh toán cho seller               | `true`  |

---

## Frontend Usage Example

```typescript
// hooks/useFeatureFlags.ts
const { data } = useSWR('/api/feature-flags', fetcher);

// Component
if (!data?.PAYMENT_MOMO) {
  return null; // Hide MoMo payment option
}
```

---

## Ghi chú kỹ thuật

- Service chỉ chấp nhận key thuộc danh sách `FEATURE_FLAG_KEYS`.
- Key không hợp lệ trả `FEATURE_FLAG_INVALID_KEY`.
- Với key hợp lệ nhưng chưa tồn tại DB, API update sẽ tự tạo mới qua `upsert`.
