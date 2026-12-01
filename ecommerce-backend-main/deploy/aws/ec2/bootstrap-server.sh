#!/usr/bin/env bash

set -euo pipefail

APP_DIR="${APP_DIR:-$HOME/apps/ecommerce-backend}"

sudo apt-get update
sudo apt-get install -y ca-certificates curl git

if ! command -v docker >/dev/null 2>&1; then
  curl -fsSL https://get.docker.com | sh
fi

sudo systemctl enable --now docker
sudo usermod -aG docker "$USER"

mkdir -p "$APP_DIR/deploy/aws/ec2/certs"
mkdir -p "$APP_DIR/infra/nginx"

cat <<EOF
Server bootstrap complete.

Next steps:
1. Re-login SSH (or run: newgrp docker)
2. Create $APP_DIR/.env.runtime from .env.example
3. Copy Cloudflare Origin CA files to:
   - $APP_DIR/deploy/aws/ec2/certs/origin.crt
   - $APP_DIR/deploy/aws/ec2/certs/origin.key
EOF
