# Refactor Master Plan (Clean Code, DRY, SOLID, KISS)

## Muc Tieu

- Chuan hoa architecture theo module flow: controller -> service -> repository -> PrismaService.
- Loai bo lap code (decorator, response mapping, validation, error handling).
- Chuan hoa naming convention cho file/folder/symbol.
- Tang kha nang tai su dung de dung nhu template cho du an khac.
- Chuan hoa docs API + test case theo format van hanh chuyen nghiep.

## Nguyen Tac Bat Buoc

- Khong thay doi business behavior neu khong co yeu cau ro rang.
- Moi thay doi deu co verification: lint/type/test truoc khi merge.
- Moi phase deu co checklist va gate review.

## Phan Ky Trien Khai

### Phase 1 - Foundation (dang thuc hien)

- Tao semantic decorators cho response (`OkMessage`, `CreatedMessage`, ...).
- Ap dung cho module mau: `auth`, `profile`.
- Chuan hoa tai lieu test case theo format bang.
- Output: coding pattern co the copy cho toan bo module.

### Phase 2 - Controller Layer Standardization

- Refactor tat ca controller de:
  - Dung semantic decorators thay cho cap `@HttpCode` + `@ResponseMessage`.
  - Loai bo `return { message: ... }` du thua.
  - Chuan hoa order decorator (Auth -> Permission -> RateLimit -> Serializer -> Message).
- Gate: khong con pattern cu trong toan bo `src/routes/**/*.controller.ts`.

### Phase 3 - Service/Repository Responsibility Cleanup

- Tach ro use-case logic tai service va persistence logic tai repository.
- Dam bao repository chi lam query/filter/sort/pagination transaction.
- Dua cac helper mapping/normalization vao shared helpers/policies.
- Gate: khong con query logic phuc tap nam trong controller/service khong dung vai tro.

### Phase 3.1 - Shared Folder Cleanup (uu tien cao)

- Loai bo truy cap DB truc tiep trong guard/interceptor neu co the tach qua repository/service.
- Chuan hoa typing tai `shared/data/repositories` de giam `any`, uu tien `unknown` + generic constraints.
- Chuan hoa export tai `shared/http/pipes`, `shared/foundation/helpers`, `shared/http/decorators` de tranh default export khong an toan.
- Gate:
  - `PermissionGuard` su dung repository thay vi `PrismaService` truc tiep.
  - `BaseRepository` khong dung `Record<string, any>`.
  - `CustomZodValidationPipe` khong dung ep kieu `as any`.
  - Routes khong deep import vao subfolder ky thuat cua `src/shared`; phai dung grouped entry point (`src/shared/platform`, `src/shared/foundation`, `src/shared/http`, `src/shared/data`).
  - Cac file shared critical (`csv.helper`, `prisma.helper`, `cache.service`, `idempotency.service`, `token.service`, `prisma.service`) khong dung `as any`, `: any`, `Record<string, any>`.
  - Toan bo `src/shared` khong dung pattern cast nguy hiem `as unknown as`.
  - `shared/helpers`, `shared/decorators`, `shared/pipes` chi dung named export, khong dung `export default`.
  - Guard ten viet tat theo convention PascalCase chuan (`ApiKeyGuard`, khong dung `APIKeyGuard`).
  - Shared layer truy cap env qua `src/shared/platform`; khong dung `process.env` truc tiep (ngoai `src/shared/platform/config/index.ts` bootstrap).
  - App bootstrap (`src/main.ts`) truy cap env qua `envConfig`; khong dung `process.env` truc tiep.

### Phase 3.2 - Shared Portability (template-ready)

- Dua constants/helper/error mang tinh domain ra khoi `shared` ve tung route module tuong ung (`order`, `payment`, `pos`, `cart`).
- Giu `shared` chi chua utility, infra abstraction, auth/cache/validation cross-domain.
- Gate:
  - `shared/foundation/constants/index.ts` khong export business constants cua route domain.
  - `shared/foundation/constants/errors/index.ts` khong export business error registry cua route domain.
  - `shared/foundation/helpers/index.ts` khong export business helper cua route domain.
  - Service business import constants/helpers tu route-local files (khong import cheo tu module aggregate).
  - Script portability co generic guard chan import `*_SUCCESS` va `*_ERROR_REGISTRY` tu `src/shared/foundation/constants` ben trong `src/routes`.
  - Script portability co allowlist guard cho `shared/foundation/constants/success` va `shared/foundation/constants/errors` de ngan domain files quay tro lai shared.
  - Exception cua moi route dung error registry route-local (khong dung aggregate error registry dung chung sai boundary).
  - Auth module su dung `auth.constants.ts` tai `src/routes/auth` (gop success/error), khong lay registry tu `shared/foundation/constants`.
  - AI module su dung `ai.constant.ts` tai `src/routes/ai` cho success/error registry, khong lay registry tu `shared/foundation/constants`.
  - Notification module su dung `notification.constants.ts` tai `src/routes/notification` (gop success/error), khong lay registry tu `shared/foundation/constants`.
  - Blog module su dung `blog.constants.ts` tai `src/routes/blog` (gop success/error), khong lay registry tu `shared/foundation/constants`.
  - Coupon module su dung `coupon.constants.ts` tai `src/routes/coupon` (gop success/error), khong lay registry tu `shared/foundation/constants`.
  - Banner module su dung `banner.constants.ts` tai `src/routes/banner` (gop success/error), khong lay registry tu `shared/foundation/constants`.
  - Conversation module su dung `conversation.constants.ts` tai `src/routes/conversation` cho error registry, khong lay registry tu `shared/foundation/constants`.
  - Shop module su dung `shop.constants.ts` tai `src/routes/shop` (gop success/error), khong lay registry tu `shared/foundation/constants`.
  - Role module su dung `role.constants.ts` tai `src/routes/role` (gop success/error), khong lay registry tu `shared/foundation/constants`.
  - Language module su dung `language.constants.ts` tai `src/routes/language` (gop success/error), khong lay registry tu `shared/foundation/constants`.
  - Permission module su dung `permission.constants.ts` tai `src/routes/permission` (gop success/error), khong lay registry tu `shared/foundation/constants`.
  - Profile module su dung `profile.constants.ts` tai `src/routes/profile` (gop success/error), khong lay registry tu `shared/foundation/constants`.
  - User module su dung `user.constants.ts` tai `src/routes/user` (gop success/error), khong lay registry tu `shared/foundation/constants`.
  - Review module su dung `review.constants.ts` tai `src/routes/review` (gop success/error), khong lay registry tu `shared/foundation/constants`.
  - User-address module su dung `user-address.constants.ts` tai `src/routes/user-address` (gop success/error), khong lay registry tu `shared/foundation/constants`.
  - Qr module su dung `qr.constants.ts` tai `src/routes/qr` cho error registry, khong lay registry tu `shared/foundation/constants`.
  - Hr module su dung `hr.constants.ts` tai `src/routes/hr` cho error registry, khong lay registry tu `shared/foundation/constants`.
  - Feature-flag module su dung `feature-flag.constants.ts` tai `src/routes/feature-flag` cho error registry, khong lay registry tu `shared/foundation/constants`.
  - Catalog module su dung `catalog.constants.ts` tai `src/routes/catalog` (gop success/error), khong lay registry tu `shared/foundation/constants`.
  - Media module su dung `media.constants.ts` tai `src/routes/media` (gop success/error), khong lay registry tu `shared/foundation/constants`.
  - Payment module su dung `payment.constant.ts` cho success message keys, khong lay registry tu `shared/foundation/constants`.
  - Pos module su dung `pos.constant.ts` cho success message keys, khong lay registry tu `shared/foundation/constants`.
  - Order module su dung `order.constant.ts` cho success message keys, khong lay registry tu `shared/foundation/constants`.
  - Cart module su dung `cart.constant.ts` cho success message keys, khong lay registry tu `shared/foundation/constants`.

### Phase 4 - Naming & Structure Normalization

- Chuan hoa file/folder theo kebab-case va bo file set module.
- Chuan hoa ten method theo action rõ nghĩa (`createX`, `updateX`, `deleteX`, `getXById`).
- Gom nhom folder tai `shared` de de tim va co the tai su dung.
- Gate: naming lint + convention checklist pass.

### Phase 5 - Documentation & Test Case Rewrite

- Viet lai docs API va test-cases theo format chuan van hanh.
- Dong bo voi i18n keys, error codes, response envelope.
- Gate: docs co the dung de onboarding va UAT ngay.

### Phase 6 - Hardening & Template Extraction

- Tao bo checklist quality gate cho CI.
- Dong goi convention + snippets + guideline de reuse cho project moi.
- Gate: co `template-ready` checklist va changelog refactor.

## Checklist Moi Dot

- [ ] Scan pattern can thay doi
- [ ] Chinh sua toi thieu nhung dung muc tieu
- [ ] Lint/type check
- [ ] Spot test endpoint chinh
- [ ] Doc update
- [ ] Self-review truoc khi chuyen phase

## Lenh Kiem Tra Tieu Chuan

- `pnpm lint`
- `pnpm verify:controller-clean`
- `pnpm verify:controller-clean:100`
- `pnpm verify:layer-boundary`
- `pnpm verify:layer-boundary:100`
- `pnpm verify:logic-integrity`
- `pnpm verify:logic-integrity:100`
- `pnpm verify:shared-boundary`
- `pnpm verify:shared-boundary:100`
- `pnpm verify:shared-portability`
- `pnpm verify:shared-portability:100`
- `pnpm quality:controller`
- `pnpm quality:architecture`

## Ghi Chu

- Yeu cau "lap lai 100 lan" se duoc thuc hien theo huong automation + checklist lap (lint/test/review loop), khong the thao tac thu cong 100 vong trong 1 lan chay.
