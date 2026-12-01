# Tài liệu tham chiếu kiến trúc và luồng xử lý

Tài liệu này tóm tắt luồng xử lý request, các mẫu triển khai cốt lõi và quy ước đặt tên đang áp dụng trong dự án.

---

## Vòng đời request

```
Client Request
  │
  ▼
CustomZodValidationPipe      ← Xác thực dữ liệu body/query/params bằng Zod schema
  │
  ▼
AuthenticationGuard           ← Điều phối AccessTokenGuard / APIKeyGuard / bỏ qua (@IsPublic)
  │
  ▼
RateLimiterGuard              ← Kiểm tra giới hạn tốc độ (ưu tiên Redis, fallback in-memory Map)
  │
  ▼
Controller                    ← Nhận tham số và điều hướng sang Service
  │
  ▼
Service                       ← Xử lý nghiệp vụ, cache và lỗi
  │
  ▼
Repository                    ← Truy vấn Prisma (kế thừa BaseRepository)
  │
  ▼
ResponseInterceptor           ← Chuẩn hóa phản hồi về dạng { data, message, statusCode }
  │
  ▼
ZodSerializerInterceptor      ← Loại bỏ trường ngoài schema của DTO phản hồi
  │
  ▼
AllExceptionsFilter            ← Bắt lỗi chưa xử lý và trả phản hồi lỗi có cấu trúc
```

---

## Luồng giới hạn tốc độ

1. `RateLimiterGuard` chạy toàn cục cho mọi request (đăng ký qua `APP_GUARD`)
2. Lấy config từ `@RateLimit()` decorator metadata, hoặc skip nếu không có
3. Tạo rate key: `rate_limit:{ip}:{path}:{method}`
4. **Redis khả dụng**: `INCR` key + `EXPIRE` (atomic) -> so sánh count với limit
5. **Redis không khả dụng**: fallback sang in-memory `Map<string, { count, expiresAt }>` trong cùng instance
6. Vượt ngưỡng -> throw `429 Too Many Requests`

**Presets** (trong `rate-limit.constant.ts`):

| Preset   | Limit   | Window | Dùng cho                             |
| -------- | ------- | ------ | ------------------------------------ |
| STRICT   | 5 req   | 60s    | Register, forgot-password, 2FA setup |
| STANDARD | 30 req  | 60s    | Refresh token                        |
| RELAXED  | 100 req | 60s    | General endpoints                    |
| OTP      | 3 req   | 300s   | Send OTP                             |
| BURST    | 10 req  | 10s    | Short burst protection               |

---

## Luồng sử dụng Redis

### Mẫu graceful degradation

`RedisService` không throw ra ngoài khi mất kết nối, thay vào đó trả về `false`/`null`/`-1`.

```
Redis operation
  │
  ├─ Connected → execute command → return result
  │
  └─ Disconnected → log warning → return fallback value (null/false/-1)
```

### Redis Key Naming

- **Khóa đăng nhập**: `auth:lockout:{email}` — TTL = lockout duration
- **Số lần đăng nhập sai**: `auth:login-attempts:{email}` — TTL = lockout duration
- **Cache**: `{module}:{identifier}` — e.g. `permission:42`, `language:all`
- **Rate limit**: `rate_limit:{ip}:{path}:{method}`

Key factories nằm trong:

- `REDIS_KEYS` → auth/lockout keys (trong `redis.constant.ts`)
- `CACHE_KEYS` → cache-aside keys (trong `redis.constant.ts`)

---

## Luồng cache-aside

```
Request đọc dữ liệu
  │
  ▼
CacheService.getOrSet(key, fetchFn, ttl)
  │
  ├─ Cache HIT -> trả dữ liệu cache (deserialize từ JSON)
  │
  └─ Cache MISS -> gọi fetchFn() -> lưu vào Redis -> trả dữ liệu

Request ghi dữ liệu (create/update/delete)
  │
  ▼
Execute mutation via Repository
  │
  ▼
Invalidate cache (fire-and-forget with `void` prefix)
  ├─ invalidate(key)          ← single entry (update/delete)
  └─ invalidateByPrefix(prefix) ← all entries for module (create)
```

**TTL chọn theo tần suất thay đổi:**

- `SHORT` (60s) — data thay đổi liên tục
- `MEDIUM` (300s) — default cho single record reads
- `LONG` (3600s) — data ít thay đổi (languages, categories)
- `EXTRA_LONG` (86400s) — static reference data (role IDs)

---

## Luồng công việc nền BullMQ

```
Service cần gửi tác vụ bất đồng bộ
  │
  ▼
QueueService.enqueue{JobName}(data)
  │
  ├─ Success -> Job được thêm vào Redis queue -> Worker xử lý
  │
  └─ Failure -> Fallback sang xử lý đồng bộ (graceful degradation)

Worker (Processor)
  │
  ▼
Extends WorkerHost → process(job)
  │
  ├─ Success → Job removed (removeOnComplete: count 100)
  │
  └─ Failure → Retry with exponential backoff (3 attempts, 2s base delay)
               → After all retries fail → Job kept in failed (removeOnFail: count 500)
```

### Thêm job type mới

1. Thêm queue name vào `QUEUE_NAMES` + job name vào `JOB_NAMES` (trong `queue.constants.ts`)
2. Register queue trong `QueueModule` (`BullModule.registerQueue`)
3. Tạo Processor class extends `WorkerHost` — implement `process(job)`
4. Thêm method vào `QueueService` — `enqueue{JobName}(data)`
5. Trong Service: try enqueue, catch → sync fallback

---

## Luồng xác thực

```
Request vào
  │
  ▼
AuthenticationGuard (global)
  │
  ├─ @IsPublic() / @Auth(AuthMethod.NONE) → SKIP → cho qua
  │
  ├─ Default (Bearer) → AccessTokenGuard
  │   └─ Verify JWT → extract { userId, deviceId, roleId, roleName }
  │       → set vào request[REQUEST_USER_KEY]
  │
  └─ @Auth(AuthMethod.API_KEY) → APIKeyGuard
      └─ Verify API key từ header
```

### Luồng đăng nhập (chi tiết)

1. **Check lockout** — Redis `auth:lockout:{email}` → nếu có → 423 Locked
2. **Find user** — Prisma query include role
3. **Verify password** — bcrypt compare
4. **Verify 2FA** (nếu user có `totpSecret`) — TOTP code hoặc backup OTP code
5. **Clear lockout** — Xóa attempt counter + lockout flag từ Redis
6. **Upsert device** — Ghi nhận device info (userAgent, ip)
7. **Generate tokens** — Sign access + refresh JWT (parallel) → persist refresh token to DB

### Failed Login → Lockout

```
Wrong password
  │
  ▼
Redis INCR auth:login-attempts:{email} (TTL = lockout duration)
  │
  ├─ attempts < MAX_LOGIN_ATTEMPTS → throw InvalidCredentials
  │
  └─ attempts >= MAX_LOGIN_ATTEMPTS
      → SET auth:lockout:{email} = "1" (TTL = lockout duration)
      → Mọi login tiếp theo bị block ngay bước 1
```

---

## Luồng transaction

```
Service cần mutation nhiều bước
  │
  ▼
PrismaService.executeTransaction(async (tx) => { ... })
  │
  ▼
Trả về `TransactionResult<T>`
  ├─ { success: true, data: T }     → tiếp tục
  └─ { success: false, error: Error } → throw hoặc handle
```

Dùng discriminated union, luôn kiểm tra `result.success` trước khi truy cập `result.data`.

---

## Luồng xử lý lỗi

```
Service catch error
  │
  ▼
Check error type
  ├─ isUniqueConstraintPrismaError(error) → throw DomainErrors.AlreadyExists()
  ├─ isNotFoundPrismaError(error)         → throw DomainErrors.NotFound()
  └─ Unknown error                        → re-throw (caught by AllExceptionsFilter)

DomainErrors.NotFound()
  │
  ▼
createErrorFactory(REGISTRY)('ERROR_KEY', options)
  │
  ▼
HttpException with { errorCode, message: i18nKey, statusCode }
  │
  ▼
AllExceptionsFilter → translate i18n key → return structured error response
```

---

## Quy ước thứ tự import

Mỗi file sắp xếp imports theo 3 nhóm, cách nhau bằng dòng trống:

1. **External packages** — `@nestjs/common`, `nestjs-zod`, `zod`, `date-fns`, ...
2. **Shared modules** — `src/shared/foundation`, `src/shared/platform`, `src/shared/http`, `src/shared/data`
3. **Local module** — `./product.repo`, `./dto`, `../auth.model`, ...

---

## Quy ước đặt tên tổng hợp

| Loại               | Convention                          | Ví dụ                           |
| ------------------ | ----------------------------------- | ------------------------------- |
| Folder module      | singular, kebab-case                | `src/routes/product/`           |
| File               | `{module}.{type}.ts`                | `product.service.ts`            |
| File DTO           | `{action}-{module}.dto.ts`          | `create-product.dto.ts`         |
| Zod Schema         | PascalCase + `Schema`               | `ProductSchema`                 |
| Type               | PascalCase + `Type`                 | `ProductType`                   |
| DTO Class          | PascalCase + `Dto`                  | `CreateProductRequestDto`       |
| Service            | PascalCase + `Service`              | `ProductService`                |
| Repository         | PascalCase + `Repository`           | `ProductRepository`             |
| Controller path    | plural, kebab-case                  | `@Controller('products')`       |
| Route param        | camelCase + `Id`                    | `:productId`                    |
| Error registry     | SCREAMING_SNAKE + `_ERROR_REGISTRY` | `PRODUCT_ERROR_REGISTRY`        |
| Error code         | prefix + number                     | `PROD001`                       |
| Success constants  | SCREAMING_SNAKE + `_SUCCESS`        | `PRODUCT_SUCCESS`               |
| i18n key (error)   | `Error.{PascalCase}`                | `Error.ProductNotFound`         |
| i18n key (success) | `Success.{PascalCase}`              | `Success.ProductCreated`        |
| Cache key          | `{module}:{id}`                     | `product:42`                    |
| Cache prefix       | `{module}:`                         | `product:`                      |
| Redis key (auth)   | `auth:{purpose}:{identifier}`       | `auth:lockout:user@mail.com`    |
| Queue name         | lowercase                           | `email`                         |
| Job name           | kebab-case                          | `send-otp`                      |
| Filter/Sort fields | `{MODULE}_ALLOWED_FILTER_FIELDS`    | `PRODUCT_ALLOWED_FILTER_FIELDS` |
| Barrel export      | `index.ts` trong mỗi namespace      | `src/shared/platform/index.ts`  |
