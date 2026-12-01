#!/usr/bin/env bash

set -euo pipefail

APP_DIR="${APP_DIR:-$HOME/apps/ecommerce-backend}"
COMPOSE_FILE="${COMPOSE_FILE:-docker-compose.server.yml}"
RUNTIME_ENV_FILE="${RUNTIME_ENV_FILE:-.env.runtime}"
DEPLOY_ENV_FILE="${DEPLOY_ENV_FILE:-.deploy.env}"
CERT_DIR="${CERT_DIR:-deploy/aws/ec2/certs}"

cd "$APP_DIR"

if [[ ! -f "$RUNTIME_ENV_FILE" ]]; then
  echo "Missing runtime env file: $APP_DIR/$RUNTIME_ENV_FILE" >&2
  exit 1
fi

if [[ ! -f "$DEPLOY_ENV_FILE" ]]; then
  echo "Missing deploy env file: $APP_DIR/$DEPLOY_ENV_FILE" >&2
  exit 1
fi

if [[ ! -f "$CERT_DIR/origin.crt" || ! -f "$CERT_DIR/origin.key" ]]; then
  echo "Missing Cloudflare Origin CA files in $APP_DIR/$CERT_DIR" >&2
  exit 1
fi

echo "${GHCR_TOKEN:?GHCR_TOKEN is required}" \
  | docker login ghcr.io -u "${GHCR_USERNAME:?GHCR_USERNAME is required}" --password-stdin

docker compose --env-file "$DEPLOY_ENV_FILE" -f "$COMPOSE_FILE" pull
docker compose --env-file "$DEPLOY_ENV_FILE" -f "$COMPOSE_FILE" up -d --remove-orphans

docker image prune -af --filter "until=168h" >/dev/null 2>&1 || true
