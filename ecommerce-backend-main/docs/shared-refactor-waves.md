# Shared Refactor Waves

## Mục tiêu

- Chuẩn hóa `src/shared` theo đúng vai trò cross-cutting, có thể tái sử dụng cho dự án khác như một template.
- Giữ ranh giới rõ ràng giữa controller, service, repository, helper, infra adapter và contract.
- Refactor theo từng đợt nhỏ, có gate kiểm tra rõ ràng, không đổi business behavior ngoài phạm vi được kiểm soát.

## Đợt 1 — Naming, Export, Boundary Baseline

- Chuẩn hóa `shared/config` theo hướng named export và folder chuyên trách.
- Đổi naming file repository trong `shared` sang `*.repository.ts`.
- Tách khái niệm service và repository trong `SharedModule`.
- Chuẩn hóa tài liệu test case theo một mẫu thống nhất để các đợt sau chỉ cần áp dụng lại.

**Exit criteria**

- `pnpm verify:shared-boundary:100` pass.
- `pnpm verify:shared-portability:100` pass.
- Không còn default export cho `envConfig`.
- Shared repository dùng full-word naming.

## Đợt 2 — Regroup Shared By Responsibility

- Gom `shared` thành các nhóm rõ nghĩa:
  - `config`
  - `contracts`
  - `infrastructure`
  - `application`
  - `presentation`
- Di chuyển dần các thành phần như `types`, `models`, `abstractions`, `services`, `decorators`, `interceptors`, `filters`, `pipes` vào đúng nhóm.
- Giữ barrel exports ổn định để giảm rủi ro khi đổi cấu trúc.
- Naming chuẩn trong `shared` ưu tiên phản ánh đúng vai trò kỹ thuật:
  - `abstractions` -> `ports`
  - `models` -> `schemas`
- Grouped entrypoints ưu tiên cho app/routes:
  - `src/shared/http`
  - `src/shared/foundation`
  - `src/shared/platform`
  - `src/shared/data`
- Tách vật lý đúng namespace để tránh kiểu tổ chức chỉ đúng ở barrel:
  - `src/shared/data/repositories`
  - `src/shared/data/schemas`

**Exit criteria**

- Cấu trúc thư mục phản ánh đúng vai trò kỹ thuật.
- Import graph đơn giản hơn, ít deep import hơn.
- Shared có thể copy sang dự án khác mà không kéo theo business module.
- Không còn thư mục top-level mơ hồ kiểu `src/shared/repositories`, `src/shared/schemas`, `src/shared/ports`, `src/shared/contracts`.

## Đợt 3 — Responsibility Cleanup Across Modules

- Rà soát controller, service, repository của các route module để bảo đảm:
  - Controller chỉ nhận request/response và gọi use case.
  - Service giữ orchestration và business rules.
  - Repository chỉ xử lý persistence/query.
- Chuẩn hóa naming method theo action rõ nghĩa: `createX`, `updateX`, `deleteX`, `getXById`, `listX`.

**Exit criteria**

- Không còn business logic nặng trong controller.
- Không còn query orchestration nằm sai chỗ trong service/controller.
- Naming method/file/folder nhất quán toàn dự án.

## Đợt 4 — Documentation, Test Cases, Template Extraction

- Rewrite toàn bộ API docs và test-case docs theo chuẩn thống nhất.
- Đồng bộ message key, error code, response envelope với runtime hiện tại.
- Trích xuất bộ guideline có thể dùng làm template cho dự án mới.

**Exit criteria**

- API docs có thể dùng trực tiếp cho onboarding và UAT.
- Test-case docs cùng một cấu trúc bảng chuẩn.
- Có checklist template-ready cho toàn bộ backend.
