# Shared Layer Guide

## Mục tiêu

- Giữ `src/shared` đúng vai trò cross-cutting và template-ready.
- Giảm deep import không cần thiết.
- Chuẩn hóa điểm vào import theo trách nhiệm kỹ thuật.

## Import Entry Points

- `src/shared/http`
  - Dùng cho `decorators`, `dtos`, `filters`, `guards`, `interceptors`, `pipes`, `pagination`.
- `src/shared/foundation`
  - Dùng cho `constants`, `helpers`, `types`, `utils`, `factories`.
- `src/shared/platform`
  - Dùng cho `envConfig`, `services`, `queues`.
- `src/shared/data`
  - Dùng cho `repositories`, `schemas`.

## Quy tắc sử dụng

- App layer và route modules nên ưu tiên import từ grouped entry points.
- Nội bộ bên trong `src/shared` ưu tiên import tương đối theo file/folder gần nhất để tránh vòng phụ thuộc qua barrel.
- Không đưa business constant, business error registry hoặc business helper của từng module route vào `src/shared`.

## Ví dụ

```ts
import { ActiveUser, PaginationWithSortDto } from 'src/shared/http';
import { CACHE_KEYS, ErrorMetadata } from 'src/shared/foundation';
import { CacheService, envConfig } from 'src/shared/platform';
import { BaseRepository, UserSchema } from 'src/shared/data';
```
