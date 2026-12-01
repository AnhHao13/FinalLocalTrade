import {
  Injectable,
  CanActivate,
  ExecutionContext,
  Logger,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

import { AUTH_METADATA_KEY, AuthMetadata } from '../decorators/auth.decorator';
import { AuthMethod, REQUEST_USER_KEY, CACHE_TTL } from '../../foundation/constants';
import { CacheService } from '../../platform/services';
import { AccessTokenPayload, DecodedToken } from '../../foundation/types';
import { AuthErrors } from 'src/routes/auth/auth.exception';
import { RolePermissionRepository } from '../../data/repositories';

/** Cached structure for role permission lookups */
interface CachedRolePermissions {
  roleIds: number[];
  permissions: { path: string; method: string }[];
}

/**
 * Global guard that checks if the authenticated user's role has permission
 * to access the current route.
 *
 * Execution order: AuthenticationGuard → PermissionGuard → AppThrottlerGuard
 *
 * Behavior:
 * - Skips for @IsPublic() routes (AuthMethod.NONE)
 * - Verifies the role is active (Bài 101)
 * - Matches route method + path against role's assigned permissions
 * - Converts Express `:param` patterns to Swagger `{param}` format for matching
 */
@Injectable()
export class PermissionGuard implements CanActivate {
  private readonly logger = new Logger(PermissionGuard.name);

  constructor(
    private readonly reflector: Reflector,
    private readonly cacheService: CacheService,
    private readonly rolePermissionRepo: RolePermissionRepository,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // 1. Check if route is public — skip permission check
    const metadata = this.reflector.getAllAndOverride<AuthMetadata | undefined>(
      AUTH_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );

    const methods = metadata?.methods?.length
      ? metadata.methods
      : [AuthMethod.BEARER];

    if (methods.includes(AuthMethod.NONE)) return true;

    // 2. Get authenticated user from request
    const request = context.switchToHttp().getRequest();
    const user = request[REQUEST_USER_KEY] as
      | DecodedToken<AccessTokenPayload>
      | undefined;

    if (!user) return true; // No user attached = auth guard will handle

    // 3. Get route method and path
    const method = request.method as string;
    const routePath = request.route?.path as string | undefined;

    // If no route pattern available (e.g., raw middleware), skip
    if (!routePath) return true;

    // Convert Express `:param` → Swagger `{param}` for DB matching
    const normalizedPath = routePath.replace(/:(\w+)/g, '{$1}');

    // 4. Fetch role permissions (cached)
    const roleIds =
      user.roleIds?.length && user.roleIds.every((roleId) => roleId > 0)
        ? user.roleIds
        : [user.roleId];
    const roleData = await this.getRolePermissions(roleIds);

    if (!roleData) {
      this.logger.warn(
        `No active roles found for roleIds=${roleIds.join(',')}, denying access`,
      );
      throw AuthErrors.ForbiddenResource();
    }

    // 5. Check user still has at least one active role
    if (roleData.roleIds.length === 0) {
      this.logger.warn(
        `All roles inactive for userId=${user.userId}, denying access`,
      );
      throw AuthErrors.AccountDisabled();
    }

    // 6. Check if role has matching permission
    const hasPermission = roleData.permissions.some(
      (p) => p.method === method && p.path === normalizedPath,
    );

    if (!hasPermission) {
      this.logger.debug(
        `Permission denied: roles=${roleData.roleIds.join(',')} method=${method} path=${normalizedPath}`,
      );
      throw AuthErrors.ForbiddenResource();
    }

    return true;
  }

  /**
   * Get role permissions from cache, falling back to DB on cache miss.
   * Uses MEDIUM TTL since permissions don't change frequently.
   */
  private async getRolePermissions(
    roleIds: number[],
  ): Promise<CachedRolePermissions | null> {
    const normalizedRoleIds = Array.from(new Set(roleIds)).sort(
      (a, b) => a - b,
    );
    const cacheKey = `cache:role:permissions:multi:${normalizedRoleIds.join(',')}`;

    return this.cacheService.getOrSet<CachedRolePermissions | null>(
      cacheKey,
      async () => {
        const roles =
          await this.rolePermissionRepo.findActiveRolesWithPermissions(
            normalizedRoleIds,
          );

        if (roles.length === 0) {
          return { roleIds: [], permissions: [] };
        }

        const permissions = Array.from(
          new Map(
            roles
              .flatMap((role) => role.permissions)
              .map((permission) => [
                `${permission.method}:${permission.path}`,
                permission,
              ]),
          ).values(),
        );

        return {
          roleIds: roles.map((role) => role.id),
          permissions,
        };
      },
      CACHE_TTL.MEDIUM,
    );
  }
}
