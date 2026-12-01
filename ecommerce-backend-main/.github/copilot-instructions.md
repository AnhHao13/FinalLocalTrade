# Project Guidelines

## Code Style

- Follow NestJS layered flow: controller -> service -> repository -> PrismaService.
- Keep feature modules in `src/routes/<module>/` and follow this file set:
  - `<module>.controller.ts`, `<module>.service.ts`, `<module>.repo.ts`, `<module>.model.ts`, `<module>.exception.ts`, `<module>.module.ts`, `dto/index.ts`
- Use barrel imports for shared code:
  - Use `from 'src/shared/services'`, `from 'src/shared/helpers'`, `from 'src/shared/constants'`
  - Avoid deep imports like `src/shared/services/redis.service`.
- Keep naming consistent with existing modules (singular module folders, kebab-case files).

## Architecture

- Stack: NestJS 11, Prisma 7, PostgreSQL, Redis, Zod 4, BullMQ.
- Request lifecycle (order matters):
  - `CustomZodValidationPipe` -> `AuthenticationGuard` -> `PermissionGuard` -> `RateLimiterGuard` -> Controller -> `ResponseInterceptor` + `ZodSerializerInterceptor` -> `AllExceptionsFilter`
- `SharedModule` (`src/shared/shared.module.ts`) is `@Global()`.
  - Do not re-import shared providers in feature modules.
- Repository baseline:
  - Extend `BaseRepository` in `src/shared/repositories/base.repo.ts`.
  - Configure `allowedFilterFields` and `allowedSortFields` in repository config.
  - Prefer soft-delete behavior unless a task explicitly needs hard delete.

## Build And Test

- Install dependencies: `pnpm install`
- Local infra: `docker compose up -d`
- Run app in watch mode: `pnpm start:dev`
- Lint: `pnpm lint`
- Build: `pnpm build`
- Unit tests: `pnpm test`
- E2E tests: `pnpm test:e2e`
- Common data/setup scripts:
  - `pnpm import:dev`
  - `pnpm create-permissions:dev`
  - `pnpm cleanup:dev`

## Conventions

- Zod is the single source of truth for DTO and model types.
  - Define schema in `.model.ts` or DTO schema files.
  - Infer types with `z.infer<typeof Schema>`.
  - Avoid standalone TypeScript interfaces for request/response models.
- All user-facing messages must be i18n keys, never raw text.
  - Error keys from `src/shared/constants/errors/*`
  - Success keys from `src/shared/constants/success/*`
- Use shared error factory pattern (`createErrorFactory`) for module exceptions.
- In services, translate Prisma errors via helpers from `src/shared/helpers`.
- Cache-aside pattern:
  - Use `CacheService.getOrSet(...)` for reads when suitable.
  - Invalidate cache keys/prefixes on mutations.
- Controller requirements:
  - Always validate response with `@ZodSerializerDto(...)`.
  - Use `@ResponseMessage(...)` for mutating success responses.
  - Use `@RateLimit(...)` where endpoint-level policy is required.

## Agent Gotchas

- Env validation is strict at startup (`src/shared/config.ts`); invalid env exits immediately.
- Keep Docker and non-Docker connection strings aligned (`postgres`/`redis` service names in container network vs localhost outside Docker).
- Prisma client is generated to `generated/prisma/`.
- Redis layer degrades gracefully; do not assume Redis operations throw on failure.

## Key References

- Architecture flows: `docs/architecture-flow.md`
- New module workflow: `docs/new-feature-guide.md`
- Prisma migration workflow: `docs/prisma-migrate.md`
- API docs: `docs/api/`
- Test-case docs: `docs/test-cases/`
- DevOps and platform operations: `docs/devops-setup.md`, `docs/platform-operations.md`

## Exemplars

- Reference feature module: `src/routes/permission/`
- Complex auth flows: `src/routes/auth/`
- Base repository: `src/shared/repositories/base.repo.ts`
- Error factory: `src/shared/factories/error.factory.ts`
