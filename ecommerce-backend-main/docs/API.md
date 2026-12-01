# Tài liệu API Ecommerce Backend

> Base URL: http://localhost:3000/api
>
> Trừ các API được ghi rõ là công khai, mọi API đều yêu cầu Authorization: Bearer <accessToken> hợp lệ.

## Mục tiêu

- Cung cấp chỉ mục API ở mức hệ thống để tra cứu nhanh.
- Thống nhất quy ước request/response, xác thực, phân quyền.
- Điều hướng tới tài liệu chi tiết theo module và kịch bản kiểm thử.

## Điều hướng nhanh

- Tài liệu chi tiết theo module: docs/api
- Kịch bản kiểm thử theo module: docs/test-cases
- Chuẩn viết tài liệu: docs/documentation-standards.md
- Kế hoạch refactor theo đợt: docs/shared-refactor-waves.md
- Luồng kiến trúc backend: docs/architecture-flow.md
- Quy trình thêm module mới: docs/new-feature-guide.md

## Quy ước phản hồi chuẩn

### Phản hồi thành công

```json
{
  "success": true,
  "statusCode": 200,
  "message": "General.Ok",
  "data": {}
}
```

### Phản hồi lỗi

```json
{
  "success": false,
  "statusCode": 400,
  "errorCode": "GENERAL_BAD_REQUEST",
  "message": "General.BadRequest"
}
```

## Quy ước phân trang và truy vấn danh sách

| Tham số         | Kiểu   | Mặc định       | Mô tả                                  |
| --------------- | ------ | -------------- | -------------------------------------- |
| page            | number | 1              | Trang hiện tại                         |
| size hoặc limit | number | 10             | Số bản ghi mỗi trang                   |
| sort            | string | createdAt:desc | Sắp xếp theo field:asc hoặc field:desc |
| filters         | object | -              | Bộ lọc theo quy ước từng module        |

## Quy ước xác thực và phân quyền

- Công khai: không yêu cầu JWT.
- Bearer JWT: yêu cầu access token hợp lệ.
- API Key: dùng cho một số callback nội bộ (ví dụ webhook).
- Quản trị: yêu cầu role/permission tương ứng theo module.

## Danh mục module

- Tổng quan chuẩn API: docs/api/00-overview.md
- Health check: docs/api/01-health-check.md
- Authentication: docs/api/02-authentication.md
- Profile: docs/api/03-profile.md
- Users: docs/api/04-users.md
- Roles: docs/api/05-roles.md
- Permissions: docs/api/06-permissions.md
- Languages: docs/api/07-languages.md
- User addresses: docs/api/08-user-addresses.md
- Media: docs/api/09-media.md
- Shop: docs/api/10-shop.md
- Address: docs/api/11-address.md
- Catalog brands: docs/api/12-catalog-brands.md
- Catalog categories: docs/api/13-catalog-categories.md
- Catalog products: docs/api/14-catalog-products.md
- Cart: docs/api/15-cart.md
- Orders: docs/api/16-orders.md
- POS: docs/api/17-pos.md
- Payments: docs/api/19-payments.md
- AI: docs/api/20-ai.md
- Banners: docs/api/21-banners.md
- Coupons: docs/api/22-coupons.md
- Blogs: docs/api/23-blogs.md
- HR attendance: docs/api/24-hr-attendance.md
- QR codes: docs/api/25-qr-codes.md
- Conversations: docs/api/26-conversations.md
- Notifications: docs/api/27-notifications.md
- Feature flags: docs/api/28-feature-flags.md

## Nguyên tắc cập nhật tài liệu

- Không tự ý thay đổi hợp đồng API nếu code chưa thay đổi tương ứng.
- Giữ nguyên endpoint, enum, message key và ví dụ JSON theo thực tế runtime.
- Khi thêm API mới, cập nhật đồng thời tài liệu module và test-case liên quan.
