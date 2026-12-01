#!/usr/bin/env bash
set -euo pipefail

ITERATIONS="${1:-100}"
ROUTES_DIR="src/routes"
MAIN_BOOTSTRAP_FILE="src/main.ts"

if ! [[ "$ITERATIONS" =~ ^[0-9]+$ ]] || [[ "$ITERATIONS" -lt 1 ]]; then
  echo "[verify-layer-boundary] iterations must be a positive integer"
  exit 1
fi

check_controllers() {
  local controller_files
  controller_files=$(find "$ROUTES_DIR" -type f -name '*.controller.ts')

  if grep -n -E "from ['\"].*\.repo['\"]" $controller_files >/dev/null; then
    echo "[verify-layer-boundary] controller imports repository directly"
    grep -n -E "from ['\"].*\.repo['\"]" $controller_files | head -n 20
    return 1
  fi

  if grep -n -E "PrismaService|generated/prisma|@prisma/client|src/shared/platform/services/prisma.service" $controller_files >/dev/null; then
    echo "[verify-layer-boundary] controller depends on prisma/db layer"
    grep -n -E "PrismaService|generated/prisma|@prisma/client|src/shared/platform/services/prisma.service" $controller_files | head -n 20
    return 1
  fi
}

check_services() {
  local service_files
  service_files=$(find "$ROUTES_DIR" -type f -name '*.service.ts')

  if grep -n -E "@(Controller|Get|Post|Patch|Put|Delete|UseGuards|ApiTags)\(" $service_files >/dev/null; then
    echo "[verify-layer-boundary] service contains controller/route decorator"
    grep -n -E "@(Controller|Get|Post|Patch|Put|Delete|UseGuards|ApiTags)\(" $service_files | head -n 20
    return 1
  fi
}

check_repositories() {
  local repo_files
  repo_files=$(find "$ROUTES_DIR" -type f -name '*.repo.ts')

  if [[ -z "$repo_files" ]]; then
    return 0
  fi

  if grep -n -E "@(Controller|Get|Post|Patch|Put|Delete|UseGuards|ApiTags)\(" $repo_files >/dev/null; then
    echo "[verify-layer-boundary] repository contains controller/route decorator"
    grep -n -E "@(Controller|Get|Post|Patch|Put|Delete|UseGuards|ApiTags)\(" $repo_files | head -n 20
    return 1
  fi
}

check_runtime_config_usage() {
  if grep -n "process\.env" "$MAIN_BOOTSTRAP_FILE" >/dev/null; then
    echo "[verify-layer-boundary] main bootstrap must use envConfig, not process.env directly"
    grep -n "process\.env" "$MAIN_BOOTSTRAP_FILE" | head -n 20
    return 1
  fi
}

check_root_shared_import_style() {
  if grep -R -n "from './shared/" src --include="*.ts" --exclude-dir="shared" >/dev/null; then
    echo "[verify-layer-boundary] root src files must import shared modules via src/shared/* alias"
    grep -R -n "from './shared/" src --include="*.ts" --exclude-dir="shared" | head -n 20
    return 1
  fi
}

for ((i = 1; i <= ITERATIONS; i++)); do
  check_controllers
  check_services
  check_repositories
  check_runtime_config_usage
  check_root_shared_import_style
done

echo "[verify-layer-boundary] passed $ITERATIONS iteration(s)"
