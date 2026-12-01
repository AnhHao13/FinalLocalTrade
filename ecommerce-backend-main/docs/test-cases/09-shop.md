# Test Cases - Shop

## Mục tiêu

- Xác nhận luồng quản lý shop của seller: đăng ký, xem shop của tôi, cập nhật thông tin.
- Xác nhận các ràng buộc role, uniqueness, tích hợp GHN và cache invalidation.

## Danh sách test case

| ID      | Test Case Description                                      | Require                                 | Pre-Condition                     | Data Test Case                                     | Test Case Procedure | Expected Output                                                                                |
| ------- | ---------------------------------------------------------- | ------------------------------------------- | --------------------------------- | -------------------------------------------------- | ------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| SHOP-01 | Đăng ký shop thành công (client nâng cấp seller)           | `POST /shop/register` tạo shop hợp lệ       | User có role client, chưa có shop | Body đăng ký shop hợp lệ                           | 1) Gọi API đăng ký 2) kiểm tra DB user + shop     | HTTP `201`; shop tạo thành công; role user nâng cấp đúng policy; cache liên quan bị invalidate |
| SHOP-02 | Đăng ký shop thành công với user đã là seller/admin        | Không làm sai role hiện tại                 | User seller/admin chưa có shop    | Body đăng ký shop hợp lệ                           | 1) Gọi API đăng ký                                | HTTP `201`; role giữ nguyên theo policy; shop tạo thành công                                   |
| SHOP-03 | Đăng ký shop thất bại do đã có shop                        | Mỗi user chỉ có một shop active theo policy | User đã có shop                   | Body hợp lệ                                        | 1) Gọi API đăng ký                                | HTTP `409`; `errorCode = SHOP_ALREADY_EXISTS`                                                  |
| SHOP-04 | Đăng ký shop thất bại do chưa xác thực                     | Endpoint đăng ký yêu cầu auth               | Không có access token             | Body hợp lệ                                        | 1) Gọi API đăng ký không token                    | HTTP `401`                                                                                     |
| SHOP-05 | Đăng ký shop thất bại do validation                        | DTO strict và field bắt buộc                | User đã đăng nhập                 | Body thiếu field hoặc sai kiểu/format              | 1) Gọi API đăng ký                                | HTTP `422`; lỗi validation chi tiết                                                            |
| SHOP-06 | Đăng ký shop khi GHN lỗi nhưng DB vẫn tạo thành công       | Hệ thống degrade gracefully với GHN         | GHN tạm lỗi                       | Body hợp lệ                                        | 1) Gọi API đăng ký                                | HTTP `201`; shop vẫn được tạo; `ghnShopId` xử lý theo policy hiện hành                         |
| SHOP-07 | Xem shop của tôi thành công                                | `GET /shop/me` trả shop của user hiện tại   | User đã có shop                   | Không có                                           | 1) Gọi API `GET /shop/me`                         | HTTP `200`; trả đúng shop ownership; response hợp lệ                                           |
| SHOP-08 | Xem shop của tôi thất bại do chưa có shop                  | Trả not found chuẩn                         | User chưa đăng ký shop            | Không có                                           | 1) Gọi API `GET /shop/me`                         | HTTP `404`; `errorCode = SHOP_NOT_FOUND`                                                       |
| SHOP-09 | Cập nhật shop thành công                                   | `PATCH /shop/me` cập nhật thông tin hợp lệ  | User đã có shop                   | Body patch hợp lệ (name, phone, address, email...) | 1) Gọi API update 2) kiểm tra DB                  | HTTP `200`; field cập nhật đúng; cache shop bị invalidate                                      |
| SHOP-10 | Cập nhật địa chỉ kích hoạt sync GHN khi cần                | Thay đổi vùng địa lý xử lý GHN đúng policy  | User có shop, GHN cấu hình        | Body đổi province/district/ward/detail             | 1) Gọi API update địa chỉ 2) kiểm tra `ghnShopId` | HTTP `200`; đồng bộ GHN theo policy, không làm hỏng dữ liệu shop                               |
| SHOP-11 | Cập nhật shop khi GHN lỗi vẫn giữ dữ liệu nội bộ nhất quán | GHN lỗi không làm fail toàn bộ trái policy  | User có shop; GHN tạm lỗi         | Body đổi address hợp lệ                            | 1) Gọi API update                                 | HTTP theo policy hiện hành; dữ liệu nội bộ không inconsistent                                  |
| SHOP-12 | Cập nhật shop thất bại do chưa có shop                     | Trả not found chuẩn                         | User chưa có shop                 | Body patch hợp lệ                                  | 1) Gọi API update                                 | HTTP `404`; `errorCode = SHOP_NOT_FOUND`                                                       |
| SHOP-13 | Cập nhật shop thất bại do validation/field lạ              | DTO strict mode                             | User có shop                      | Body có field cấm hoặc dữ liệu sai format          | 1) Gọi API update                                 | HTTP `422`; lỗi validation                                                                     |

## Ghi chú thực thi

- Kiểm tra response envelope chuẩn và i18n key.
- Kiểm tra ownership chặt chẽ: user chỉ thao tác shop của chính mình.
- Với case GHN, ưu tiên test cả happy path và degraded path để đảm bảo tính ổn định.
