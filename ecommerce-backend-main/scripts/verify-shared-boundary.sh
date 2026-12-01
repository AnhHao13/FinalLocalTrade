#!/usr/bin/env bash
set -euo pipefail

ITERATIONS="${1:-100}"
SHARED_DIR="src/shared"
ROUTES_DIR="src/routes"
PERMISSION_GUARD="$SHARED_DIR/http/guards/permission.guard.ts"
SHARED_MODULE="$SHARED_DIR/shared.module.ts"
BASE_REPO="$SHARED_DIR/data/repositories/base.repository.ts"
LEGACY_REPOSITORIES_DIR="$SHARED_DIR/repositories"
LEGACY_SCHEMAS_DIR="$SHARED_DIR/schemas"
LEGACY_PORTS_DIR="$SHARED_DIR/ports"
LEGACY_CONTRACTS_DIR="$SHARED_DIR/contracts"
ZOD_PIPE="$SHARED_DIR/http/pipes/custom-zod-validation.pipe.ts"
CRITICAL_SHARED_FILES=(
  "$SHARED_DIR/foundation/helpers/csv.helper.ts"
  "$SHARED_DIR/foundation/helpers/prisma.helper.ts"
  "$SHARED_DIR/platform/services/cache.service.ts"
  "$SHARED_DIR/platform/services/idempotency.service.ts"
  "$SHARED_DIR/platform/services/token.service.ts"
  "$SHARED_DIR/platform/services/prisma.service.ts"
)

if ! [[ "$ITERATIONS" =~ ^[0-9]+$ ]] || [[ "$ITERATIONS" -lt 1 ]]; then
  echo "[verify-shared-boundary] iterations must be a positive integer"
  exit 1
fi

for ((i = 1; i <= ITERATIONS; i++)); do
  grep -q "RolePermissionRepository" "$PERMISSION_GUARD" || {
    echo "[verify-shared-boundary] pass $i failed: PermissionGuard must use RolePermissionRepository"
    exit 1
  }

  ! grep -q "PrismaService" "$PERMISSION_GUARD" || {
    echo "[verify-shared-boundary] pass $i failed: PermissionGuard must not depend directly on PrismaService"
    exit 1
  }

  grep -q "RolePermissionRepository" "$SHARED_MODULE" || {
    echo "[verify-shared-boundary] pass $i failed: SharedModule must register RolePermissionRepository"
    exit 1
  }

  ! [[ -d "$LEGACY_REPOSITORIES_DIR" ]] || {
    echo "[verify-shared-boundary] pass $i failed: legacy shared/repositories folder must be removed in favor of shared/data/repositories"
    exit 1
  }

  ! [[ -d "$LEGACY_SCHEMAS_DIR" ]] || {
    echo "[verify-shared-boundary] pass $i failed: legacy shared/schemas folder must be removed in favor of shared/data/schemas"
    exit 1
  }

  ! [[ -d "$LEGACY_PORTS_DIR" ]] || {
    echo "[verify-shared-boundary] pass $i failed: legacy shared/ports folder must be removed"
    exit 1
  }

  ! [[ -d "$LEGACY_CONTRACTS_DIR" ]] || {
    echo "[verify-shared-boundary] pass $i failed: shared/contracts namespace must be removed"
    exit 1
  }

  grep -q "ApiKeyGuard" "$SHARED_DIR/http/guards/api-key.guard.ts" || {
    echo "[verify-shared-boundary] pass $i failed: api-key guard class must follow ApiKeyGuard naming convention"
    exit 1
  }

  ! grep -q "Record<string, any>" "$BASE_REPO" || {
    echo "[verify-shared-boundary] pass $i failed: BaseRepository must avoid Record<string, any>"
    exit 1
  }

  ! grep -q "as any" "$ZOD_PIPE" || {
    echo "[verify-shared-boundary] pass $i failed: custom zod pipe must avoid any cast export"
    exit 1
  }

  ! grep -R -n -E "from ['\"]src/shared/(platform|foundation|http|data)/.+" "$ROUTES_DIR" --include="*.ts" >/dev/null || {
    echo "[verify-shared-boundary] pass $i failed: routes must use shared barrel imports, not deep shared imports"
    exit 1
  }

  ! grep -R -n "as unknown as" "$SHARED_DIR" --include="*.ts" >/dev/null || {
    echo "[verify-shared-boundary] pass $i failed: shared layer must avoid unsafe double-cast pattern (as unknown as)"
    exit 1
  }

  ! grep -R -n "export default" "$SHARED_DIR/foundation/helpers" "$SHARED_DIR/http/decorators" "$SHARED_DIR/http/pipes" --include="*.ts" >/dev/null || {
    echo "[verify-shared-boundary] pass $i failed: shared helpers/decorators/pipes must use named exports only"
    exit 1
  }

  ! grep -R -n "process\.env" "$SHARED_DIR" --include="*.ts" | grep -v "$SHARED_DIR/platform/config/index.ts" >/dev/null || {
    echo "[verify-shared-boundary] pass $i failed: shared layer must use centralized envConfig (except config bootstrap)"
    exit 1
  }

  ! grep -n -E "as any|: any\b|Record<string, any>" "${CRITICAL_SHARED_FILES[@]}" >/dev/null || {
    echo "[verify-shared-boundary] pass $i failed: critical shared files must avoid any typing"
    exit 1
  }
done

echo "[verify-shared-boundary] passed $ITERATIONS iteration(s)"
