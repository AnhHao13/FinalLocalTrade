## 1. Tạo baseline migration

1. Tạo thư mục `prisma/migrations/0_init`.
2. Dựa vào `schema.prisma`, tạo migration SQL bằng câu lệnh sau:

   ```bash
    npx prisma migrate diff \
    --from-empty \
    --to-schema prisma/schema.prisma \
    --script > prisma/migrations/0_init/migration.sql
   ```

3. Đánh dấu migration `0_init` đã được áp dụng. Lệnh dưới đây không thay đổi cấu trúc database, chỉ cập nhật metadata trong bảng `_prisma_migrations`.

   ```bash
   npx prisma migrate resolve --applied 0_init
   ```

## 2. Bổ sung tính năng chưa được Prisma Schema hỗ trợ

Điều kiện áp dụng:

- Schema phải đồng bộ với database hiện tại.
- Dự án phải dùng `prisma migrate` thay vì `prisma db push`.

Ví dụ: thêm **Partial Unique Indexes** vào một bảng PostgreSQL. Prisma Schema chưa hỗ trợ trực tiếp, nhưng có thể bổ sung bằng cách chỉnh file migration.

1. Tạo migration rỗng bằng `npx prisma migrate dev --create-only`.

   Prisma sẽ đối chiếu lịch sử migration, `schema.prisma` và trạng thái database để sinh migration mới. Với `--create-only`, lệnh chỉ tạo file migration và chưa apply vào database.

2. Thêm SQL sau vào migration vừa tạo:

   ```sql
   CREATE UNIQUE INDEX permission_path_method_unique
   ON "Permission" (path, method)
   WHERE "deletedAt" IS NULL;
   ```

3. Chạy `npx prisma migrate dev` để apply migration.

## 3. Chỉnh sửa custom migration

Trong một số thay đổi schema, migration mặc định có thể gây mất dữ liệu. Khi đó cần chỉnh sửa migration trước khi apply.

Tham khảo: [Customizing migrations](https://www.prisma.io/docs/orm/prisma-migrate/workflows/customizing-migrations)

### Workflow migration khuyến nghị

- Chạy `npx prisma migrate dev --create-only` để tạo migration.
- Chỉnh file migration theo nhu cầu.
- Chạy `npx prisma migrate dev` để apply.

Nếu chỉnh sai hoặc migration failed, xử lý theo phần dưới.

### Xử lý khi migration failed

- Đánh dấu migration đã rollback:

  ```bash
  npx prisma migrate resolve --rolled-back <migration-name>
  ```

- Sửa file migration.
- Triển khai lại migration:

  ```bash
  npx prisma migrate deploy
  ```

## Lưu ý vận hành

- Không chỉnh trực tiếp database production nếu chưa có migration tương ứng.
- Nếu buộc phải hotfix trực tiếp trên database, cần bổ sung SQL tương ứng vào migration để đồng bộ lịch sử và tránh drift.
