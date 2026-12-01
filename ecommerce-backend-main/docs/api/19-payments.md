# API Thanh toán (Payments)

Tài liệu này bám theo `payment.controller.ts`, `payment.service.ts`, `payment.repo.ts` và DTO hiện tại.

---

## 19.1 Tra cứu thanh toán theo mã

|                   |                                                                |
| ----------------- | -------------------------------------------------------------- |
| **Đường dẫn API** | `GET /payments/:paymentCode`                                   |
| **Xác thực**      | Bearer Token                                                   |
| **Mô tả**         | Trả về payment và danh sách order liên quan theo mã thanh toán |

### Điều kiện truy cập

- Người dùng phải là chủ của ít nhất một order thuộc payment đó.
- Hoặc người dùng có role Admin.

### Path params

| Trường        | Kiểu     | Bắt buộc | Mô tả                         |
| ------------- | -------- | -------- | ----------------------------- |
| `paymentCode` | `string` | Có       | Tối thiểu 3, tối đa 100 ký tự |

### Phản hồi thành công

**HTTP 200** - `General.Ok`

```json
{
  "success": true,
  "statusCode": 200,
  "message": "General.Ok",
  "data": {
    "id": 12,
    "code": "PAY-20260320-ABC123",
    "method": "BANK_TRANSFER",
    "status": "PENDING",
    "amount": 900000,
    "referenceNumber": null,
    "orders": [
      {
        "id": 101,
        "userId": 25,
        "status": "PENDING_PAYMENT",
        "items": []
      }
    ]
  }
}
```

### Trường hợp lỗi

| HTTP | errorCode                     | message                | Điều kiện                            |
| ---- | ----------------------------- | ---------------------- | ------------------------------------ |
| 401  | `GENERAL_UNAUTHORIZED`        | `General.Unauthorized` | Thiếu/sai token                      |
| 403  | `ECOMMERCE_PAYMENT_FORBIDDEN` | `Payment.Forbidden`    | Không phải owner và không phải Admin |
| 404  | `ECOMMERCE_PAYMENT_NOT_FOUND` | `Payment.NotFound`     | Không tồn tại payment theo code      |

---

## 19.2 Webhook chuyển khoản ngân hàng

|                   |                                                                                    |
| ----------------- | ---------------------------------------------------------------------------------- |
| **Đường dẫn API** | `POST /payments/webhook/bank-transfer`                                             |
| **Xác thực**      | API Key (`x-api-key`)                                                              |
| **Mô tả**         | Nhận webhook bank transfer, ghi nhận transaction và cố gắng đối soát payment/order |

> Endpoint dùng `@Auth(AuthMethod.API_KEY)`, không dùng JWT.

### Header bắt buộc

| Header      | Giá trị        |
| ----------- | -------------- |
| `x-api-key` | API key nội bộ |

### Nội dung yêu cầu

Schema: `BankTransferWebhookRequestSchema` (`strict`)

| Trường               | Kiểu                      | Bắt buộc | Mô tả                                        |
| -------------------- | ------------------------- | -------- | -------------------------------------------- |
| `paymentCode`        | `string`                  | Không    | min 3, max 100                               |
| `amount`             | `number \| string-number` | Có       | Số tiền > 0 (`z.coerce.number().positive()`) |
| `gateway`            | `string`                  | Có       | min 2, max 100                               |
| `referenceNumber`    | `string`                  | Không    | max 255                                      |
| `accountNumber`      | `string`                  | Không    | max 100                                      |
| `transactionContent` | `string`                  | Không    | max 5000                                     |
| `body`               | `string`                  | Không    | max 10000                                    |

```json
{
  "paymentCode": "PAY-20260320-ABC123",
  "amount": "900000",
  "gateway": "SEPAY",
  "referenceNumber": "SP-998877",
  "accountNumber": "1234567890",
  "transactionContent": "PAY-20260320-ABC123 CHUYEN KHOAN",
  "body": "raw payload..."
}
```

### Hành vi xử lý theo code

1. Luôn ghi transaction record vào `paymentTransaction`.
2. Resolve `paymentCode` từ `paymentCode` hoặc parse từ `transactionContent/body`.
3. Nếu không resolve được code: trả về `matched: false`.
4. Nếu không tìm thấy payment: trả về `matched: false, paymentCode`.
5. Nếu payment đã `SUCCESS`: trả về `alreadyProcessed: true`.
6. Nếu trạng thái/phương thức hiện tại không chấp nhận webhook: `ignored: true`.
7. Nếu lệch tiền: `ignored: true`, `reason: Payment.AmountMismatch`.
8. Nếu hợp lệ: cập nhật payment `SUCCESS`, cập nhật order status theo policy, phát sự kiện notification và invalidate cache.

### Phản hồi thành công

**HTTP 200** - `Payment.WebhookProcessed`

Ví dụ khi đối soát thành công:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Payment.WebhookProcessed",
  "data": {
    "matched": true,
    "payment": {
      "id": 12,
      "status": "SUCCESS"
    }
  }
}
```

Ví dụ khi bỏ qua vì không khớp payment code:

```json
{
  "success": true,
  "statusCode": 200,
  "message": "Payment.WebhookProcessed",
  "data": {
    "matched": false
  }
}
```

### Trường hợp lỗi

| HTTP | errorCode              | message                | Điều kiện              |
| ---- | ---------------------- | ---------------------- | ---------------------- |
| 401  | `GENERAL_UNAUTHORIZED` | `General.Unauthorized` | Thiếu/sai `x-api-key`  |
| 422  | `VALIDATION_ERROR`     | `Validation.Failed`    | Payload sai schema Zod |
