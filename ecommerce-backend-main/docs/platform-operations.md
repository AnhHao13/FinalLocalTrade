# Vận hành nền tảng

Tài liệu này mô tả các thành phần vận hành hỗ trợ đang có trong repository. Đây là lớp bổ trợ cho triển khai và giám sát, không thay thế quy trình triển khai chính.

Định hướng triển khai chính thức xem tại `docs/devops-setup.md`.

## Phạm vi tài liệu

- Docker + NGINX reverse proxy cho môi trường local.
- Monitoring local bằng Prometheus + Grafana.
- Kubernetes manifests tham khảo.
- ArgoCD GitOps tham khảo.
- Terraform scaffold tham khảo.
- Ansible playbook tham khảo.

## 1. Monitoring local

Khởi động ứng dụng local:

```bash
docker compose up -d
```

Khởi động monitoring stack:

```bash
docker compose -f docker-compose.yml -f docker-compose.monitoring.yml up -d
```

Các địa chỉ truy cập:

- API qua NGINX: `http://localhost:8080/api`
- Prometheus: `http://localhost:9090`
- Grafana: `http://localhost:3003`

Tài khoản mặc định Grafana:

- User: `admin`
- Password: `admin123456`

## 2. Kubernetes (tham khảo)

Manifest hiện có:

- `infra/k8s/base`
- `infra/k8s/overlays/prod`

Ứng dụng đọc cấu hình nhạy cảm từ `Secret` tên `ecommerce-backend-secrets`. Tối thiểu cần cung cấp:

- `DATABASE_URL`
- `REDIS_URL`
- `SESSION_SECRET`
- `ACCESS_TOKEN_SECRET`
- `REFRESH_TOKEN_SECRET`
- `SECRET_API_KEY`
- `OPENAI_API_KEY`

Áp dụng overlay production:

```bash
kubectl apply -k infra/k8s/overlays/prod
```

## 3. GitOps (tham khảo)

Mẫu ArgoCD Application:

- `infra/gitops/argocd/application.yaml`

Luồng khuyến nghị:

1. CI chạy build/test image.
2. Push image lên registry.
3. Cập nhật image tag trong overlay hoặc qua image updater.
4. ArgoCD tự đồng bộ vào cluster.

## 4. Terraform (tham khảo)

Thư mục Terraform:

- `infra/terraform/aws`

Hiện tại đây là scaffold khởi tạo hạ tầng cơ bản, chưa phải luồng triển khai chính được áp dụng hàng ngày.

## 5. Ansible (tham khảo)

Khi cần vận hành máy ảo reverse proxy độc lập ngoài cluster:

- Inventory: `infra/ansible/inventory/production.ini`
- Playbook: `infra/ansible/playbooks/nginx-reverse-proxy.yml`

Playbook trên tập trung cài đặt NGINX và cấu hình reverse proxy tới backend upstream.
