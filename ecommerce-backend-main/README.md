# E-Commerce Backend

Backend ecommerce dùng NestJS + Prisma + PostgreSQL + Redis, hỗ trợ:

- Auth nhiều role và permission
- Catalog, cart, order, payment, review
- POS cho cửa hàng vật lý với tab checkout
- AI endpoints dùng OpenAI
- Websocket notification
- Docker local, monitoring local, GitHub Actions, Render staging, AWS production

## Local Setup

1. Chuẩn bị env local

```bash
cp .env.example .env.local
```

Chuẩn env đang dùng:

- `.env` (dev, chạy backend thường)
- `.env.local` (docker/local profile)
- `.env.staging` (Render staging)
- `.env.production` (production)
- `.env.example` (template)

Load profile:

```bash
pnpm start:dev                # load .env
pnpm start:dev:local          # load .env -> .env.local
pnpm start:dev:staging        # local app + staging profile, override CORS localhost for frontend/Postman
pnpm start:staging            # Render staging (.env -> .env.staging) + migrate
pnpm start:prod               # AWS production (.env -> .env.production) + migrate
```

4. Chạy local bằng Docker

```bash
docker compose up -d --build

# Hoặc dùng 1 lệnh để bật Docker rồi chạy backend watch mode
pnpm start:dev:with-docker
```

API local Docker chạy ở `http://localhost:3001/api`.

Monitoring local:

```bash
docker compose -f docker-compose.yml -f docker-compose.monitoring.yml up -d
```

- NGINX reverse proxy: `http://localhost:8080`
- Prometheus: `http://localhost:9090`
- Grafana: `http://localhost:3003`

3. Kiểm tra health

```bash
curl http://localhost:3001/api/health
```

## Quality Commands

```bash
pnpm lint
pnpm build
pnpm test --runInBand
```

## Docker

- Local dev image: [Dockerfile.local](/Volumes/DataSSD/Developer/Projects/ecommerce/ecommerce-backend/Dockerfile.local)
- Production image: [Dockerfile](/Volumes/DataSSD/Developer/Projects/ecommerce/ecommerce-backend/Dockerfile)
- Production entrypoint: [docker/entrypoint.prod.sh](/Volumes/DataSSD/Developer/Projects/ecommerce/ecommerce-backend/docker/entrypoint.prod.sh)
- Monitoring compose: [docker-compose.monitoring.yml](/Volumes/DataSSD/Developer/Projects/ecommerce/ecommerce-backend/docker-compose.monitoring.yml)
- Server compose: [docker-compose.server.yml](/Volumes/DataSSD/Developer/Projects/ecommerce/ecommerce-backend/docker-compose.server.yml)

## CI/CD

- CI workflow: [.github/workflows/ci.yml](/Volumes/DataSSD/Developer/Projects/ecommerce/ecommerce-backend/.github/workflows/ci.yml)
- Production deploy workflow: [.github/workflows/deploy-production-aws.yml](/Volumes/DataSSD/Developer/Projects/ecommerce/ecommerce-backend/.github/workflows/deploy-production-aws.yml)
- Render staging blueprint: [render.yaml](/Volumes/DataSSD/Developer/Projects/ecommerce/ecommerce-backend/render.yaml)

## DevOps Guide

Đường đi khuyến nghị hiện tại:

- Local: Docker Compose
- Staging: Render + Neon
- Production: AWS server + Docker Compose + Cloudflare

Chi tiết đầy đủ nằm ở:

- [docs/devops-setup.md](/Volumes/DataSSD/Developer/Projects/ecommerce/ecommerce-backend/docs/devops-setup.md)
- [deploy/aws/ec2/bootstrap-server.sh](/Volumes/DataSSD/Developer/Projects/ecommerce/ecommerce-backend/deploy/aws/ec2/bootstrap-server.sh)
- [.env.example](/Volumes/DataSSD/Developer/Projects/ecommerce/ecommerce-backend/.env.example)

## Platform Guide

- Platform operations: [docs/platform-operations.md](/Volumes/DataSSD/Developer/Projects/ecommerce/ecommerce-backend/docs/platform-operations.md)
- Kubernetes + GitOps + Terraform + Ansible: [infra](/Volumes/DataSSD/Developer/Projects/ecommerce/ecommerce-backend/infra)

## Health Check

```bash
curl http://localhost:3001/api/health
```

## Metrics

```bash
curl http://localhost:3001/api/metrics
```
