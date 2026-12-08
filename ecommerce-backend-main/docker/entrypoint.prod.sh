#!/bin/sh

set -eu

if [ "${SKIP_DB_MIGRATION:-false}" != "true" ]; then
  echo "Running prisma migrate deploy..."
  ./node_modules/.bin/prisma migrate deploy
fi

exec "$@"
