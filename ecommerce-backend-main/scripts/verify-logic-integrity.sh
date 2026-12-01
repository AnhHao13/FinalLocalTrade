#!/usr/bin/env bash
set -euo pipefail

ITERATIONS="${1:-100}"

if ! [[ "$ITERATIONS" =~ ^[0-9]+$ ]] || [[ "$ITERATIONS" -lt 1 ]]; then
  echo "[verify-logic-integrity] iterations must be a positive integer"
  exit 1
fi

AI_SERVICE="src/routes/ai/ai.service.ts"
AI_MODULE="src/routes/ai/ai.module.ts"
PAYOUT_SERVICE="src/routes/payment/seller-payout.service.ts"
PAYOUT_REPO="src/routes/payment/seller-payout.repo.ts"
PAYMENT_MODULE="src/routes/payment/payment.module.ts"
LEGACY_AUTH_ROLE_SERVICE="src/routes/auth/role.service.ts"

for ((i = 1; i <= ITERATIONS; i++)); do
  grep -q "AiRepository" "$AI_SERVICE" || {
    echo "[verify-logic-integrity] pass $i failed: AiService must use AiRepository"
    exit 1
  }
  ! grep -q "PrismaService" "$AI_SERVICE" || {
    echo "[verify-logic-integrity] pass $i failed: AiService must not depend directly on PrismaService"
    exit 1
  }
  grep -q "AiRepository" "$AI_MODULE" || {
    echo "[verify-logic-integrity] pass $i failed: AiModule must provide AiRepository"
    exit 1
  }

  grep -q "SellerPayoutRepository" "$PAYOUT_SERVICE" || {
    echo "[verify-logic-integrity] pass $i failed: SellerPayoutService must use SellerPayoutRepository"
    exit 1
  }
  ! grep -q "PrismaService" "$PAYOUT_SERVICE" || {
    echo "[verify-logic-integrity] pass $i failed: SellerPayoutService must not depend directly on PrismaService"
    exit 1
  }
  test -f "$PAYOUT_REPO" || {
    echo "[verify-logic-integrity] pass $i failed: SellerPayoutRepository file is missing"
    exit 1
  }
  grep -q "SellerPayoutRepository" "$PAYMENT_MODULE" || {
    echo "[verify-logic-integrity] pass $i failed: PaymentModule must provide SellerPayoutRepository"
    exit 1
  }

  ! test -f "$LEGACY_AUTH_ROLE_SERVICE" || {
    echo "[verify-logic-integrity] pass $i failed: legacy auth role service should not exist"
    exit 1
  }
done

echo "[verify-logic-integrity] passed $ITERATIONS iteration(s)"
