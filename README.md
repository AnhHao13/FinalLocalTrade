# LocalTrade

LocalTrade là sàn thương mại điện tử cho sản phẩm OCOP. Frontend Next.js sử dụng API NestJS trong `ecommerce-backend-main`. PostgreSQL lưu dữ liệu nghiệp vụ và Redis hỗ trợ cache, hàng đợi và phiên xử lý.

## Chạy trên máy

Cần Node.js 22, Docker Compose và pnpm 10.26.2. Từ thư mục repo, chạy lần lượt.

```powershell
node scripts/local-env.mjs
docker compose -f compose.local.yml up -d --wait
cd ecommerce-backend-main
npx --yes pnpm@10.26.2 install --frozen-lockfile
npx --yes pnpm@10.26.2 exec prisma generate
npx --yes pnpm@10.26.2 exec prisma migrate deploy
npx --yes pnpm@10.26.2 import:dev
npx --yes pnpm@10.26.2 create-permissions:dev
npx --yes pnpm@10.26.2 exec tsx seeds/localtrade-demo.ts
npx --yes pnpm@10.26.2 start:dev
```

Mở terminal thứ hai tại thư mục repo.

```powershell
cd frontend
npm ci
npm run dev
```

Mở [LocalTrade](http://localhost:3000). Các tài khoản minh họa là `buyer@localtrade.example`, `seller@localtrade.example` và `admin@localtrade.example`. Lấy mật khẩu tương ứng từ `LOCALTRADE_DEMO_PASSWORD` hoặc `ADMIN_PASSWORD` trong file môi trường local. Tài khoản minh họa chỉ được seed trên database local.

Để chạy kiểm tra HTTP cho catalog, phân quyền, duyệt OCOP, QR, đơn hàng và chat, chạy `node scripts/smoke-localtrade.mjs` từ gốc repo. Báo cáo chạy local nằm trong `evidence/local/`.

## Dịch vụ tích hợp

Các khóa dưới đây nhập tại trang **Quản trị → Cài đặt** (`/admin/cai-dat`). Giá trị được mã hóa trong database và có hiệu lực ngay, không cần khởi động lại. File `.env` chỉ giữ cấu hình hạ tầng (cổng, URL, database, Redis, JWT, S3) vì cần có trước khi ứng dụng chạy; các khóa tích hợp không đọc từ `.env`.

- **Email (Gmail):** bật xác minh 2 bước cho tài khoản Gmail, tạo [mật khẩu ứng dụng](https://myaccount.google.com/apppasswords), rồi nhập `GMAIL_USER` (địa chỉ Gmail) và `GMAIL_APP_PASSWORD` (mật khẩu ứng dụng 16 ký tự, không phải mật khẩu Gmail). `EMAIL_FROM_NAME` là tên người gửi, mặc định `LocalTrade`. Bấm "Gửi email thử" ở trang cài đặt để kiểm tra.
- **Địa chỉ:** cấu hình `GHN_API_TOKEN` cho tỉnh, huyện, xã và `GOONG_API_KEY` cho gợi ý dự phòng. Người dùng có thể nhập địa chỉ bằng tay.
- **SePay:** nhập `SEPAY_BANK_CODE`, `SEPAY_BANK_ACCOUNT_NO`, `SEPAY_ACCOUNT_NAME`, `SEPAY_WEBHOOK_API_KEY`. Trong SePay, chọn xác thực API Key và sự kiện tiền vào, trỏ webhook tới `/api/payments/webhook/sepay` trên website. Kiểm tra bằng tài khoản test trước khi bật giao dịch thật. [Tài liệu SePay](https://developer.sepay.vn/en/sepay-webhooks/tich-hop-webhook)

## Triển khai

Website chạy tại [localtrade.store](https://localtrade.store), trên một VPS dùng chung có sẵn nginx.

- **CI** ([localtrade-ci.yml](.github/workflows/localtrade-ci.yml)) chạy ở mọi lần push: build, lint, test backend và frontend, quét secret bằng gitleaks. Với nhánh `main`, CI build hai image `localtrade-backend` và `localtrade-frontend` rồi đẩy lên GitHub Container Registry, gắn tag là mã commit.
- **Deploy** ([localtrade-deploy.yml](.github/workflows/localtrade-deploy.yml)) chạy sau khi CI của `main` xanh. Workflow SSH vào VPS, đưa bản clone repo về đúng commit, tải image mới và khởi động lại bằng [compose.production.yml](compose.production.yml). VPS không build gì.
- **nginx** trên VPS nhận HTTPS và chuyển vào các cổng nội bộ `127.0.0.1:3310` (web) và `127.0.0.1:3311` (webhook SePay). Cấu hình mẫu ở [deploy/nginx-localtrade.conf](deploy/nginx-localtrade.conf); chứng chỉ do certbot cấp.

### Chuẩn bị VPS (một lần)

1. Cài Docker, clone repo vào `/var/www/localtrade`.
2. Trong thư mục đó, tạo `.env` gồm `POSTGRES_PASSWORD` (chuỗi URL-safe) và `IMAGE_PREFIX=ghcr.io/<chủ repo viết thường>`.
3. Tạo `backend.production.env` gồm `SESSION_SECRET`, `ACCESS_TOKEN_SECRET`, `REFRESH_TOKEN_SECRET`, `SECRET_API_KEY` (chuỗi ngẫu nhiên từ 32 ký tự), `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, `ADMIN_PHONE_NUMBER`, `LOCALTRADE_DEMO_PASSWORD` (mật khẩu các tài khoản minh họa) `CORS_ALLOWED_ORIGINS=https://localtrade.store` và `TRUST_PROXY_HOPS=1` (backend đứng sau nginx và web Next.js). Hai file này không đưa lên Git.
4. Cài site nginx theo file mẫu, rồi chạy `certbot --nginx -d localtrade.store -d www.localtrade.store -d admin.localtrade.store`.

### Cấu hình GitHub

Trong environment `production`: secret `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_KNOWN_HOSTS`; biến `DEMO_URL` (`https://localtrade.store`), `DEPLOY_PORT` (nếu SSH không dùng cổng 22) và `DEPLOY_PATH` (mặc định `/var/www/localtrade`).

Sau lần deploy đầu tiên, tạo vai trò, quyền và dữ liệu minh họa:

```bash
docker compose -f compose.production.yml exec -T backend node_modules/.bin/tsx seeds/import.ts
docker compose -f compose.production.yml exec -T backend node_modules/.bin/tsx seeds/create-permissions.ts
docker compose -f compose.production.yml exec -T -e LOCALTRADE_DEMO_SEED=true backend node_modules/.bin/tsx seeds/localtrade-demo.ts
```

Chạy lại bước tạo quyền khi thêm API được phân quyền. Các khóa Gmail, GHN và SePay nhập ở trang Cài đặt của bản đang chạy.

## Kiểm thử và minh chứng

- **Backend:** lint ở chế độ kiểm tra, build, Jest và coverage.
- **Frontend:** lint, TypeScript và Next.js production build.
- **CI/CD:** GitHub Actions lưu báo cáo Jest/ESLint, coverage và gitleaks dưới dạng artifacts.
