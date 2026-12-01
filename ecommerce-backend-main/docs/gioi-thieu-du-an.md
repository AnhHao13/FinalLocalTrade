# Giới thiệu dự án

Ecommerce Backend là hệ thống backend cho sàn thương mại điện tử đa vai trò, định hướng tương tự mô hình marketplace.

## Vai trò nghiệp vụ chính

- Khách hàng: xem sản phẩm, thêm vào giỏ hàng, đặt mua, theo dõi đơn hàng, đánh giá sản phẩm.
- Người bán (Seller): quản lý gian hàng, sản phẩm, SKU, đơn hàng và tương tác khách hàng.
- Quản trị (Admin): quản lý người dùng, vai trò, quyền, danh mục hệ thống và cấu hình vận hành.

## Các chức năng nổi bật

- Sử dụng Access Token và Refresh Token cho xác thực, đồng thời quản lý thiết bị đăng nhập.

- Hỗ trợ xác thực hai yếu tố (2FA).

- Phân quyền theo Role và Permission.

- Mô hình sản phẩm đa biến thể (size, màu, tồn kho, giá, barcode).

- Hỗ trợ thanh toán và đối soát theo mã QR.

- Hỗ trợ tác vụ nền (Cron Job/Queue) để gửi thông báo định kỳ.

## Mô hình dữ liệu nghiệp vụ cốt lõi

- **Language**: quản lý danh mục ngôn ngữ hệ thống.
- **User**: thông tin tài khoản người dùng.
- **UserTranslation**: dữ liệu đa ngôn ngữ cho hồ sơ người dùng.
- **RefreshToken**: quản lý phiên đăng nhập và xoay vòng token.

Để phục vụ OTP email cho đăng ký và quên mật khẩu:

- **VerificationCode**: lưu OTP và thời điểm hết hạn.

Để phục vụ phân quyền hệ thống:

- **Role**: định nghĩa nhóm quyền.
- **Permission**: định nghĩa quyền truy cập theo path + method.

> Quan hệ giữa **Role** và **Permission** là n-n, cần bảng trung gian `RolePermission`.

Liên quan đến danh mục và sản phẩm:

- **Product**: thông tin sản phẩm chính.
- **ProductTranslation**: thông tin đa ngôn ngữ của sản phẩm.
- **Category**: danh mục sản phẩm phân cấp.
- **CategoryTranslation**: dữ liệu đa ngôn ngữ của danh mục.
- **Brand**: thương hiệu.
- **BrandTranslation**: dữ liệu đa ngôn ngữ của thương hiệu.

> Quan hệ **Product** - **Category** là n-n, cần bảng trung gian `ProductCategory`.
> Một **Category** cha có thể có nhiều **Category** con, dùng cột `parentCategoryId` để biểu diễn tự quan hệ 1-n.

Hỗ trợ mô hình Product Variant:

- **Variant**: trục biến thể (ví dụ màu, kích thước).
- **VariantOption**: giá trị của từng biến thể.
- **SKU**: tổ hợp biến thể có giá/tồn kho riêng.

> Quan hệ **VariantOption** - **SKU** là n-n, cần bảng trung gian `VariantOptionSKU`.

Hỗ trợ quy trình mua hàng:

- **CartItem**: sản phẩm trong giỏ hàng.
- **ProductSKUSnapshot**: snapshot SKU tại thời điểm đặt hàng để đảm bảo tính toàn vẹn lịch sử.
- **Order**: thông tin đơn hàng và trạng thái xử lý.

Hỗ trợ đánh giá sản phẩm:

- **Review**: điểm đánh giá và nhận xét sau mua.

Hỗ trợ thanh toán chuyển khoản:

- **PaymentTransaction**: lưu payload callback từ cổng thanh toán/ngân hàng để đối soát.

Chức năng nhắn tin:

- **Message**: nội dung hội thoại giữa người dùng.

## FAQ

1. Tại sao cần bảng **VerificationCode** thay vì gộp vào bảng **User**?

Liên quan đến luồng đăng ký tài khoản:

Xác minh email trước khi hoàn tất đăng ký giúp giảm email rác và tránh xung đột dữ liệu tài khoản.
