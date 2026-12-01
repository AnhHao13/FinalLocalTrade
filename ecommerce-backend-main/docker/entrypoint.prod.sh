#!/bin/sh

set -eu

if [ "${SKIP_DB_MIGRATION:-false}" != "true" ]; then
  echo "Running prisma migrate deploy..."
  pnpm prisma migrate deploy
fi

exec "$@"
