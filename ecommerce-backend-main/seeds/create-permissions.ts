/**
 * Seed script: Create Permissions
 *
 * Bootstraps the NestJS app, extracts all registered routes via Swagger,
 * bulk-inserts them as Permission records (skipping duplicates),
 * and auto-assigns ALL permissions to the Admin role.
 *
 * Usage:
 *   pnpm create-permissions:dev
 *   pnpm create-permissions:test
 */

import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from 'src/app.module';
import { envConfig, PrismaService } from 'src/shared/platform';
import { HTTPMethod, RoleName } from 'src/shared/foundation';

const logger = new Logger('CreatePermissions');
const HTTP_METHODS = new Set(['get', 'post', 'put', 'delete', 'patch']);

/** Extract module name from route path: /api/auth/login → "Auth" */
function getModuleName(path: string): string {
  const segment = path.split('/')[2]; // ["", "api", "auth", ...]
  if (!segment) return '';
  return segment.charAt(0).toUpperCase() + segment.slice(1);
}

async function main() {
  logger.log(`Environment: ${envConfig.NODE_ENV}`);

  // Bootstrap app (suppress noisy startup logs, keep script logs working)
  const app = await NestFactory.create(AppModule, {
    logger: ['error', 'warn'],
  });
  app.setGlobalPrefix('api');
  await app.init();

  // Extract all registered routes via Swagger metadata
  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder().build(),
  );

  const permissions = Object.entries(document.paths).flatMap(
    ([path, methods]) =>
      Object.keys(methods as object)
        .filter((m) => HTTP_METHODS.has(m))
        .map((m) => {
          const method =
            m.toUpperCase() as (typeof HTTPMethod)[keyof typeof HTTPMethod];
          const module = getModuleName(path);
          return {
            path,
            method,
            module,
            name: `${method} ${path}`,
            description: module,
          };
        }),
  );

  logger.log(`Found ${permissions.length} routes`);

  const prisma = app.get(PrismaService);

  // 1. Clean up duplicates: keep lowest ID per path+method, hard-delete the rest
  const existingPermissions = await prisma.permission.findMany({
    select: { id: true, path: true, method: true },
    orderBy: { id: 'asc' },
  });

  const seen = new Map<string, number>();
  const duplicateIds: number[] = [];
  for (const perm of existingPermissions) {
    const key = `${perm.method}:${perm.path}`;
    if (seen.has(key)) {
      duplicateIds.push(perm.id);
    } else {
      seen.set(key, perm.id);
    }
  }

  if (duplicateIds.length > 0) {
    await prisma.permission.deleteMany({
      where: { id: { in: duplicateIds } },
    });
    logger.log(`Cleaned up ${duplicateIds.length} duplicate permissions`);
  }

  // 2. Build set of surviving keys to avoid re-inserting existing permissions
  //    (skipDuplicates is unreliable with the Prisma pg driver adapter)
  const existingKeys = new Set(
    existingPermissions
      .filter((p) => !duplicateIds.includes(p.id))
      .map((p) => `${p.method}:${p.path}`),
  );

  const newPermissions = permissions.filter(
    (p) => !existingKeys.has(`${p.method}:${p.path}`),
  );

  if (newPermissions.length > 0) {
    const result = await prisma.permission.createMany({
      data: newPermissions,
    });
    logger.log(`Created ${result.count} new permissions`);
  }

  logger.log(
    `Total: ${newPermissions.length} new, ${permissions.length - newPermissions.length} already existed`,
  );

  // Auto-assign ALL permissions to Admin role (Bài 96)
  const adminRole = await prisma.role.findUnique({
    where: { name: RoleName.Admin },
  });

  if (adminRole) {
    const allPermissions = await prisma.permission.findMany({
      where: { deletedAt: null },
      select: { id: true },
    });

    await prisma.role.update({
      where: { id: adminRole.id },
      data: {
        permissions: {
          set: allPermissions.map((p) => ({ id: p.id })),
        },
      },
    });

    logger.log(`Assigned ${allPermissions.length} permissions to Admin role`);
  } else {
    logger.warn('Admin role not found — skipping permission assignment');
  }

  const common = [
    /^\/api\/profile(?:\/|$)/,
    /^\/api\/cart(?:\/|$)/,
    /^\/api\/orders(?:\/|$)/,
    /^\/api\/reviews(?:\/|$)/,
    /^\/api\/conversations(?:\/|$)/,
    /^\/api\/shop(?:\/me|\/register)$/,
    /^\/api\/localtrade\/session$/,
    /^\/api\/localtrade\/orders\//,
  ];
  const seller = [
    ...common,
    /^\/api\/localtrade\/seller\//,
    /^\/api\/localtrade\/evidence\//,
    /^\/api\/localtrade\/statistics$/,
  ];
  const allowed = await prisma.permission.findMany({
    where: { deletedAt: null },
    select: { id: true, path: true },
  });
  for (const [name, patterns] of [
    [RoleName.Client, common],
    [RoleName.Seller, seller],
  ] as const) {
    await prisma.role.update({
      where: { name },
      data: {
        permissions: {
          connect: allowed
            .filter(({ path }) =>
              patterns.some((pattern) => pattern.test(path)),
            )
            .map(({ id }) => ({ id })),
        },
      },
    });
  }

  await app.close();
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    logger.error('Failed to create permissions', error);
    process.exit(1);
  });
