# Hướng dẫn thiết lập DevOps

Tài liệu này mô tả luồng DevOps khuyến nghị cho dự án:

- Local: Docker Compose.
- Staging: Render + Neon `ecom_staging`.
- Production: AWS EC2/Lightsail + Docker Compose + NGINX + Cloudflare.
- CI/CD: GitHub Actions.

Mục tiêu triển khai:

- Clone repository và chạy local nhanh.
- Triển khai staging đơn giản, chi phí thấp.
- Duy trì production trên AWS để thuận lợi mở rộng dài hạn.
- Luồng nhánh và triển khai rõ ràng để đội dự án vận hành ổn định.

## 1. Kiến trúc đề xuất

### Local

- `docker-compose.yml`
- Postgres local
- Redis local
- API local tại `http://localhost:3001/api`

### Staging

- Render Web Service
- Docker image build tu repo
- Neon database: `ecom_staging`
- Redis cloud co san cua ban
- Domain: `staging-api.doanhkhoa.me`

### Production

- 1 EC2 hoac Lightsail Ubuntu
- Docker Compose tren server
- NGINX reverse proxy trong container
- Cloudflare proxied DNS + Origin CA
- Neon database: `ecom_prod`
- Domain: `api.doanhkhoa.me`

## 2. Luồng nhánh và triển khai

- `feature/*` -> mở Pull Request vào `develop`
- Pull Request chỉ chạy CI, không triển khai
- Merge vào `develop`: Render tự động triển khai staging
- Pull Request `develop -> main`: review kỹ trước khi hợp nhất
- Merge vào `main`: GitHub Actions build image và triển khai production lên AWS

Nếu cần preview theo từng PR, hiện tại chưa nên làm theo hướng miễn phí.
Sử dụng một môi trường staging ổn định sẽ dễ quản lý và kiểm soát hơn.

Lý do:

- Render Preview Environments cần gói Professional
- Preview Environments bị tính phí như service thông thường

## 3. Vì sao không dùng Render cho production

Với đồ án hoặc dự án nhỏ, Render phù hợp cho staging vì triển khai nhanh.
Tuy nhiên production nên đặt trên AWS nếu cần định hướng vận hành dài hạn.

Khuyến nghị thực tế:

- Staging: Render
- Production: AWS EC2/Lightsail

Không nên dùng ECS/EKS ở giai đoạn đầu nếu ưu tiên đơn giản và tối ưu chi phí.

Lưu ý thực tế về Render free:

- Có 750 giờ instance miễn phí mỗi tháng cho workspace
- Free service sẽ sleep sau khoảng 15 phút không có traffic
- Phù hợp staging, không phù hợp production

## 4. Lưu ý quan trọng về biến môi trường

Không thể chỉ thay `DATABASE_URL` cho mọi môi trường.
Ít nhất các biến sau phải cập nhật theo domain và hạ tầng thực tế:

- `GOOGLE_REDIRECT_URI`
- `GOOGLE_CLIENT_REDIRECT_URI`
- `FACEBOOK_REDIRECT_URI`
- `FACEBOOK_CLIENT_REDIRECT_URI`
- `CORS_ALLOWED_ORIGINS`
- `SESSION_COOKIE_DOMAIN`
- `TRUST_PROXY_HOPS`

Tệp mẫu:

- canonical: `/.env.example`

## 5. Quy trình để thành viên mới chạy local

1. Cài Docker Desktop và Git.
2. Clone repo.
3. Tạo env local:

```bash
cp .env.example .env.local
```

4. Chạy local:

```bash
docker compose up -d --build
```

5. Kiểm tra:

```bash
curl http://localhost:3001/api/health
```

Nếu cần bật monitoring local:

```bash
docker compose -f docker-compose.yml -f docker-compose.monitoring.yml up -d
```

## 6. Thiết lập staging trên Render

### B1. Tạo Neon staging

Khuyến nghị:

- branch: `staging`
- database: `ecom_staging`

Lưu `DATABASE_URL` staging vào Render.

### B2. Tạo service trên Render

Có 2 cách:

- import Blueprint từ `render.yaml`
- hoặc tạo Docker Web Service thủ công

Giá trị quan trọng:

- branch: `develop`
- health check: `/api/health`
- runtime: Docker
- plan: Free nếu đủ cho nhu cầu staging

### B3. Khai báo biến môi trường trên Render

Lấy từ `/.env.example` và điền giá trị thật theo môi trường staging.

### B4. Gắn domain Cloudflare

Khuyến nghị:

- backend staging: `staging-api.doanhkhoa.me`
- frontend staging: `staging.doanhkhoa.me`

Trên Cloudflare:

- tạo bản ghi `CNAME staging-api` trỏ tới host Render
- tạm để `DNS only` để Render xác thực domain và cấp certificate
- sau khi certificate hợp lệ, chuyển sang `Proxied`
- SSL/TLS mode: `Full`

## 7. Thiết lập production trên AWS

### B1. Tạo máy chủ

Khuyến nghị:

- Ubuntu 24.04
- 1 public IP/Elastic IP
- Security Group mo:
  - `22` tu IP cua ban
  - `80` tu Internet
  - `443` tu Internet

### B2. SSH vào server và bootstrap

```bash
chmod +x deploy/aws/ec2/bootstrap-server.sh
./deploy/aws/ec2/bootstrap-server.sh
```

### B3. Tạo runtime env

Trên server:

```bash
mkdir -p ~/apps/ecommerce-backend
cp .env.example ~/apps/ecommerce-backend/.env.runtime
```

Sửa `.env.runtime` bằng secret production thực tế.

### B4. Tạo Cloudflare Origin Certificate

Trên Cloudflare:

- SSL/TLS -> Origin Server -> Create Certificate
- server name: `api.doanhkhoa.me`

Copy 2 tệp lên server:

- `~/apps/ecommerce-backend/deploy/aws/ec2/certs/origin.crt`
- `~/apps/ecommerce-backend/deploy/aws/ec2/certs/origin.key`

### B5. Tạo DNS

Trên Cloudflare:

- tạo record `A api` trỏ đến Elastic IP của server
- bật proxy màu cam
- SSL/TLS mode: `Full (strict)`

## 8. Thiết lập GitHub cho CI/CD

### Branch protection

Bật branch protection cho:

- `develop`
- `main`

Yêu cầu:

- pull request bắt buộc
- status check bắt buộc: `CI / quality`
- cấm push trực tiếp

### GitHub Environments

Tạo 2 environment:

- `staging`
- `production`

Với `production`, bật required reviewers để mỗi lần deploy từ `main` đều có người duyệt.

Lưu ý:

- Theo tài liệu hiện tại của GitHub, required reviewers cho environment trên Free/Pro/Team thường chỉ khả dụng với public repository.
- Nếu repository là private, có thể bạn sẽ không thấy tùy chọn này.

### GitHub Variables

Repository/Environment variables cần tạo:

- `PRODUCTION_SERVER_NAME=api.doanhkhoa.me`
- `AWS_PROD_HOST=your_server_public_ip_or_host`
- `AWS_PROD_USER=ubuntu`
- `AWS_PROD_SSH_PORT=22`
- `GHCR_READ_USERNAME=your_github_username`

### GitHub Secrets

- `AWS_PROD_SSH_KEY`
- `GHCR_READ_TOKEN`

`GHCR_READ_TOKEN` là PAT có quyền `read:packages`.

## 9. Luồng deploy production

Workflow production:

- `.github/workflows/deploy-production-aws.yml`

Workflow sẽ:

1. đợi CI trên `main` thành công
2. build image và push lên GHCR
3. copy file deploy lên AWS server
4. SSH vao server
5. chạy `docker compose pull && docker compose up -d`

Các tệp được dùng trên server:

- `docker-compose.server.yml`
- `infra/nginx/nginx.server.conf.template`
- `deploy/aws/ec2/remote-deploy.sh`

## 10. Luồng deploy staging

Render sẽ tự động deploy nhánh `develop` sau khi kiểm tra pass nếu bạn import `render.yaml`.

## 11. Monitoring

Monitoring local đã có sẵn:

- Prometheus
- Grafana
- NGINX local

Trên production, có thể bổ sung:

- dùng `node-exporter` + `cadvisor` + Prometheus trên cùng server
- hoặc dùng Cloudflare + health check + UptimeRobot để có cảnh báo đơn giản hơn

Ở giai đoạn đầu, chưa cần đẩy toàn bộ workload lên Kubernetes.

## 12. Checklist vận hành

- [ ] local chay bang Docker
- [ ] Render staging tao xong
- [ ] Neon co `ecom_staging`
- [ ] Neon co `ecom_prod`
- [ ] Cloudflare co `staging-api.doanhkhoa.me`
- [ ] Cloudflare co `api.doanhkhoa.me`
- [ ] GitHub branch protection da bat
- [ ] GitHub production environment co required reviewer
- [ ] AWS server co `.env.runtime`
- [ ] AWS server co `origin.crt` va `origin.key`
