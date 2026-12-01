#!/usr/bin/env bash
set -euo pipefail

ITERATIONS="${1:-100}"
SHARED_CONSTANTS_INDEX="src/shared/foundation/constants/index.ts"
SHARED_HELPERS_INDEX="src/shared/foundation/helpers/index.ts"
SHARED_ERRORS_INDEX="src/shared/foundation/constants/errors/index.ts"
SHARED_SUCCESS_DIR="src/shared/foundation/constants/success"
SHARED_ERRORS_DIR="src/shared/foundation/constants/errors"
ROUTES_DIR="src/routes"

if ! [[ "$ITERATIONS" =~ ^[0-9]+$ ]] || [[ "$ITERATIONS" -lt 1 ]]; then
  echo "[verify-shared-portability] iterations must be a positive integer"
  exit 1
fi

for ((i = 1; i <= ITERATIONS; i++)); do
  ! find "$SHARED_SUCCESS_DIR" -maxdepth 1 -type f -name "*.success.ts" ! -name "general.success.ts" | grep -q . || {
    echo "[verify-shared-portability] pass $i failed: shared success folder must only contain cross-cutting success files"
    exit 1
  }

  ! find "$SHARED_ERRORS_DIR" -maxdepth 1 -type f -name "*.error.ts" ! -name "general.error.ts" ! -name "observability.error.ts" ! -name "validation.error.ts" | grep -q . || {
    echo "[verify-shared-portability] pass $i failed: shared errors folder must only contain cross-cutting error files"
    exit 1
  }

  ! grep -R -n -E "_SUCCESS|_ERROR_REGISTRY" "$ROUTES_DIR" --include="*.ts" | grep -E "src/shared/foundation/constants" >/dev/null || {
    echo "[verify-shared-portability] pass $i failed: routes must not import *_SUCCESS or *_ERROR_REGISTRY from shared constants"
    exit 1
  }

  ! grep -q "ECOMMERCE_DEFAULTS\|ECOMMERCE_MESSAGES\|ECOMMERCE_CODE_PREFIX\|ECOMMERCE_PATTERNS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export ecommerce domain constants"
    exit 1
  }

  ! grep -q "AUTH_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export auth route success constants"
    exit 1
  }

  ! grep -q "AI_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export ai route success constants"
    exit 1
  }

  ! grep -q "NOTIFICATION_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export notification route success constants"
    exit 1
  }

  ! grep -q "BLOG_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export blog route success constants"
    exit 1
  }

  ! grep -q "COUPON_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export coupon route success constants"
    exit 1
  }

  ! grep -q "BANNER_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export banner route success constants"
    exit 1
  }

  ! grep -q "SHOP_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export shop route success constants"
    exit 1
  }

  ! grep -q "ROLE_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export role route success constants"
    exit 1
  }

  ! grep -q "LANGUAGE_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export language route success constants"
    exit 1
  }

  ! grep -q "PERMISSION_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export permission route success constants"
    exit 1
  }

  ! grep -q "PROFILE_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export profile route success constants"
    exit 1
  }

  ! grep -q "USER_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export user route success constants"
    exit 1
  }

  ! grep -q "REVIEW_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export review route success constants"
    exit 1
  }

  ! grep -q "USER_ADDRESS_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export user-address route success constants"
    exit 1
  }

  ! grep -q "ECOMMERCE_ERROR_REGISTRY\|ecommerce.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export ecommerce domain error registry"
    exit 1
  }

  ! grep -q "AUTH_ERROR_REGISTRY\|auth.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export auth route error registry"
    exit 1
  }

  ! grep -q "AI_ERROR_REGISTRY\|ai.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export ai route error registry"
    exit 1
  }

  ! grep -q "NOTIFICATION_ERROR_REGISTRY\|notification.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export notification route error registry"
    exit 1
  }

  ! grep -q "BLOG_ERROR_REGISTRY\|blog.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export blog route error registry"
    exit 1
  }

  ! grep -q "COUPON_ERROR_REGISTRY\|coupon.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export coupon route error registry"
    exit 1
  }

  ! grep -q "BANNER_ERROR_REGISTRY\|banner.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export banner route error registry"
    exit 1
  }

  ! grep -q "CONVERSATION_ERROR_REGISTRY\|conversation.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export conversation route error registry"
    exit 1
  }

  ! grep -q "SHOP_ERROR_REGISTRY\|shop.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export shop route error registry"
    exit 1
  }

  ! grep -q "ROLE_ERROR_REGISTRY\|role.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export role route error registry"
    exit 1
  }

  ! grep -q "LANGUAGE_ERROR_REGISTRY\|language.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export language route error registry"
    exit 1
  }

  ! grep -q "PERMISSION_ERROR_REGISTRY\|permission.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export permission route error registry"
    exit 1
  }

  ! grep -q "PROFILE_ERROR_REGISTRY\|profile.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export profile route error registry"
    exit 1
  }

  ! grep -q "USER_ERROR_REGISTRY\|user.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export user route error registry"
    exit 1
  }

  ! grep -q "REVIEW_ERROR_REGISTRY\|review.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export review route error registry"
    exit 1
  }

  ! grep -q "USER_ADDRESS_ERROR_REGISTRY\|user-address.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export user-address route error registry"
    exit 1
  }

  ! grep -q "QR_ERROR_REGISTRY\|qr.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export qr route error registry"
    exit 1
  }

  ! grep -q "HR_ERROR_REGISTRY\|hr.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export hr route error registry"
    exit 1
  }

  ! grep -q "FEATURE_FLAG_ERROR_REGISTRY\|feature-flag.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export feature-flag route error registry"
    exit 1
  }

  ! grep -q "CATALOG_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export catalog route success constants"
    exit 1
  }

  ! grep -q "MEDIA_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export media route success constants"
    exit 1
  }

  ! grep -q "PAYMENT_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export payment route success constants"
    exit 1
  }

  ! grep -q "POS_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export pos route success constants"
    exit 1
  }

  ! grep -q "ORDER_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export order route success constants"
    exit 1
  }

  ! grep -q "CART_SUCCESS" "$SHARED_CONSTANTS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared constants barrel must not export cart route success constants"
    exit 1
  }

  ! grep -q "CATALOG_ERROR_REGISTRY\|catalog.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export catalog route error registry"
    exit 1
  }

  ! grep -q "MEDIA_ERROR_REGISTRY\|media.error" "$SHARED_ERRORS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared error barrel must not export media route error registry"
    exit 1
  }

  ! grep -q "buildOrderNumber\|buildPaymentCode\|buildPosTabCode\|buildScopedIdempotencyKey\|buildPaymentExpiryDate\|extractPaymentCode\|isSameMoneyAmount" "$SHARED_HELPERS_INDEX" || {
    echo "[verify-shared-portability] pass $i failed: shared helpers barrel must not export ecommerce domain helpers"
    exit 1
  }

  ! grep -R -n "src/routes/ecommerce" "$ROUTES_DIR" >/dev/null || {
    echo "[verify-shared-portability] pass $i failed: routes/ecommerce references must not exist"
    exit 1
  }

  grep -q "from './order.constant'" "$ROUTES_DIR/order/order.service.ts" || {
    echo "[verify-shared-portability] pass $i failed: order service must import route-local constants"
    exit 1
  }

  grep -q "from './order.constant'" "$ROUTES_DIR/order/order.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: order controller must import route-local constants"
    exit 1
  }

  grep -q "from './cart.constant'" "$ROUTES_DIR/cart/cart.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: cart controller must import route-local constants"
    exit 1
  }

  grep -q "from './cart.constant'" "$ROUTES_DIR/cart/cart.service.ts" || {
    echo "[verify-shared-portability] pass $i failed: cart service must import route-local constants"
    exit 1
  }

  grep -q "from './order.helper'" "$ROUTES_DIR/order/order.service.ts" || {
    echo "[verify-shared-portability] pass $i failed: order service must import route-local helpers"
    exit 1
  }

  grep -q "from './pos.constant'" "$ROUTES_DIR/pos/pos.service.ts" || {
    echo "[verify-shared-portability] pass $i failed: pos service must import route-local constants"
    exit 1
  }

  grep -q "from './pos.helper'" "$ROUTES_DIR/pos/pos.service.ts" || {
    echo "[verify-shared-portability] pass $i failed: pos service must import route-local helpers"
    exit 1
  }

  grep -q "from './payment.constant'" "$ROUTES_DIR/payment/payment.service.ts" || {
    echo "[verify-shared-portability] pass $i failed: payment service must import route-local constants"
    exit 1
  }

  grep -q "from './payment.constant'" "$ROUTES_DIR/payment/payment.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: payment controller must import route-local constants"
    exit 1
  }

  grep -q "from './pos.constant'" "$ROUTES_DIR/pos/pos.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: pos controller must import route-local constants"
    exit 1
  }

  grep -q "from './payment.helper'" "$ROUTES_DIR/payment/payment.service.ts" || {
    echo "[verify-shared-portability] pass $i failed: payment service must import route-local helpers"
    exit 1
  }

  grep -q "from './cart.error'" "$ROUTES_DIR/cart/cart.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: cart exception must use route-local error registry"
    exit 1
  }

  grep -q "from './order.error'" "$ROUTES_DIR/order/order.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: order exception must use route-local error registry"
    exit 1
  }

  grep -q "from './payment.error'" "$ROUTES_DIR/payment/payment.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: payment exception must use route-local error registry"
    exit 1
  }

  grep -q "from './pos.error'" "$ROUTES_DIR/pos/pos.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: pos exception must use route-local error registry"
    exit 1
  }

  grep -q "from './auth.constants'" "$ROUTES_DIR/auth/auth.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: auth controller must use route-local auth constants"
    exit 1
  }

  grep -q "from './auth.constants'" "$ROUTES_DIR/auth/auth.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: auth exception must use route-local auth constants"
    exit 1
  }

  grep -q "from './ai.constant'" "$ROUTES_DIR/ai/ai.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: ai controller must use route-local ai constants"
    exit 1
  }

  grep -q "from './ai.constant'" "$ROUTES_DIR/ai/ai.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: ai exception must use route-local ai constants"
    exit 1
  }

  grep -q "from './notification.constants'" "$ROUTES_DIR/notification/notification.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: notification controller must use route-local notification constants"
    exit 1
  }

  grep -q "from './notification.constants'" "$ROUTES_DIR/notification/notification.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: notification exception must use route-local notification constants"
    exit 1
  }

  grep -q "from './blog.constants'" "$ROUTES_DIR/blog/blog.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: blog controller must use route-local blog constants"
    exit 1
  }

  grep -q "from './blog.constants'" "$ROUTES_DIR/blog/blog.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: blog exception must use route-local blog constants"
    exit 1
  }

  grep -q "from './coupon.constants'" "$ROUTES_DIR/coupon/coupon.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: coupon controller must use route-local coupon constants"
    exit 1
  }

  grep -q "from './coupon.constants'" "$ROUTES_DIR/coupon/coupon.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: coupon exception must use route-local coupon constants"
    exit 1
  }

  grep -q "from './banner.constants'" "$ROUTES_DIR/banner/banner.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: banner controller must use route-local banner constants"
    exit 1
  }

  grep -q "from './banner.constants'" "$ROUTES_DIR/banner/banner.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: banner exception must use route-local banner constants"
    exit 1
  }

  grep -q "from './shop.constants'" "$ROUTES_DIR/shop/shop.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: shop controller must use route-local shop constants"
    exit 1
  }

  grep -q "from './shop.constants'" "$ROUTES_DIR/shop/shop.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: shop exception must use route-local shop constants"
    exit 1
  }

  grep -q "from './role.constants'" "$ROUTES_DIR/role/role.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: role controller must use route-local role constants"
    exit 1
  }

  grep -q "from './role.constants'" "$ROUTES_DIR/role/role.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: role exception must use route-local role constants"
    exit 1
  }

  grep -q "from './language.constants'" "$ROUTES_DIR/language/language.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: language controller must use route-local language constants"
    exit 1
  }

  grep -q "from './language.constants'" "$ROUTES_DIR/language/language.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: language exception must use route-local language constants"
    exit 1
  }

  grep -q "from './permission.constants'" "$ROUTES_DIR/permission/permission.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: permission controller must use route-local permission constants"
    exit 1
  }

  grep -q "from './permission.constants'" "$ROUTES_DIR/permission/permission.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: permission exception must use route-local permission constants"
    exit 1
  }

  grep -q "from './profile.constants'" "$ROUTES_DIR/profile/profile.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: profile controller must use route-local profile constants"
    exit 1
  }

  grep -q "from './profile.constants'" "$ROUTES_DIR/profile/profile.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: profile exception must use route-local profile constants"
    exit 1
  }

  grep -q "from './profile.constants'" "$ROUTES_DIR/profile/profile.service.ts" || {
    echo "[verify-shared-portability] pass $i failed: profile service must use route-local profile constants"
    exit 1
  }

  grep -q "from './user.constants'" "$ROUTES_DIR/user/user.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: user controller must use route-local user constants"
    exit 1
  }

  grep -q "from './user.constants'" "$ROUTES_DIR/user/user.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: user exception must use route-local user constants"
    exit 1
  }

  grep -q "from './review.constants'" "$ROUTES_DIR/review/review.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: review controller must use route-local review constants"
    exit 1
  }

  grep -q "from './review.constants'" "$ROUTES_DIR/review/review.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: review exception must use route-local review constants"
    exit 1
  }

  grep -q "from './conversation.constants'" "$ROUTES_DIR/conversation/conversation.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: conversation exception must use route-local conversation constants"
    exit 1
  }

  grep -q "from './user-address.constants'" "$ROUTES_DIR/user-address/user-address.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: user-address controller must use route-local user-address constants"
    exit 1
  }

  grep -q "from './user-address.constants'" "$ROUTES_DIR/user-address/user-address.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: user-address exception must use route-local user-address constants"
    exit 1
  }

  grep -q "from './qr.constants'" "$ROUTES_DIR/qr/qr.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: qr exception must use route-local qr constants"
    exit 1
  }

  grep -q "from './hr.constants'" "$ROUTES_DIR/hr/hr.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: hr exception must use route-local hr constants"
    exit 1
  }

  grep -q "from './feature-flag.constants'" "$ROUTES_DIR/feature-flag/feature-flag.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: feature-flag exception must use route-local feature-flag constants"
    exit 1
  }

  grep -q "from './catalog.constants'" "$ROUTES_DIR/catalog/brand.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: catalog brand controller must use route-local catalog constants"
    exit 1
  }

  grep -q "from './catalog.constants'" "$ROUTES_DIR/catalog/category.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: catalog category controller must use route-local catalog constants"
    exit 1
  }

  grep -q "from './catalog.constants'" "$ROUTES_DIR/catalog/product.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: catalog product controller must use route-local catalog constants"
    exit 1
  }

  grep -q "from './catalog.constants'" "$ROUTES_DIR/catalog/catalog.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: catalog exception must use route-local catalog constants"
    exit 1
  }

  grep -q "from './media.constants'" "$ROUTES_DIR/media/media.controller.ts" || {
    echo "[verify-shared-portability] pass $i failed: media controller must use route-local media constants"
    exit 1
  }

  grep -q "from './media.constants'" "$ROUTES_DIR/media/media.exception.ts" || {
    echo "[verify-shared-portability] pass $i failed: media exception must use route-local media constants"
    exit 1
  }
done

echo "[verify-shared-portability] passed $ITERATIONS iteration(s)"
