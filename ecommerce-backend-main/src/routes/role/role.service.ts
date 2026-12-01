import { Injectable, Logger } from '@nestjs/common';

import { CACHE_KEYS, CACHE_TTL, RoleName } from 'src/shared/foundation';
import {
  isNotFoundPrismaError,
  isUniqueConstraintPrismaError,
} from 'src/shared/foundation';
import { Filter, PaginationWithSortType } from 'src/shared/http';
import { CacheService } from 'src/shared/platform';

import { RoleRepository } from './role.repo';
import { RoleErrors } from './role.exception';
import {
  CreateRoleRequestType,
  UpdateRoleRequestType,
  AssignPermissionsRequestType,
} from './dto';

/** Names of built-in roles that cannot be renamed or deleted */
const BASE_ROLE_NAMES: Set<string> = new Set(Object.values(RoleName));

@Injectable()
export class RoleService {
  private readonly logger = new Logger(RoleService.name);

  constructor(
    private readonly roleRepository: RoleRepository,
    private readonly cacheService: CacheService,
  ) {}

  // ─── Queries ───────────────────────────────────────────────────────

  /**
   * Get the Client role ID, cached with EXTRA_LONG TTL.
   * Used by AuthService during registration.
   * Throws if role is missing from DB.
   */
  async getClientRoleId(): Promise<number> {
    const roleId = await this.cacheService.getOrSet<number>(
      CACHE_KEYS.role.clientRoleId(),
      async () => {
        const clientRole = await this.roleRepository.findByName(
          RoleName.Client,
        );

        if (!clientRole) {
          throw RoleErrors.NotFound();
        }

        return clientRole.id;
      },
      CACHE_TTL.EXTRA_LONG,
    );

    return roleId;
  }

  /** Paginated list of roles with filter/sort */
  async getRoles({
    query,
    filters = [],
  }: {
    query: PaginationWithSortType;
    filters?: Filter[];
  }) {
    return this.roleRepository.list(query, filters);
  }

  /** Get role detail by ID with all assigned permissions */
  async getRoleById(id: number) {
    const role = await this.cacheService.getOrSet(
      CACHE_KEYS.role.byId(id),
      () => this.roleRepository.findByIdWithPermissions(id),
      CACHE_TTL.MEDIUM,
    );

    if (!role) throw RoleErrors.NotFound();

    return role;
  }

  // ─── Commands ──────────────────────────────────────────────────────

  /** Create a new role. Throws on duplicate name. */
  async createRole({
    data,
    createdById,
  }: {
    data: CreateRoleRequestType;
    createdById: number;
  }) {
    try {
      const role = await this.roleRepository.create({ data, createdById });
      void this.invalidateRoleCache();
      this.logger.log(`Role created: ${role.id} - ${data.name}`);
      return role;
    } catch (error) {
      if (isUniqueConstraintPrismaError(error)) {
        throw RoleErrors.AlreadyExists();
      }
      throw error;
    }
  }

  /**
   * Update an existing role.
   * Guards: base roles cannot be renamed; Admin role cannot be deactivated.
   */
  async updateRole({
    id,
    data,
    updatedById,
  }: {
    id: number;
    data: UpdateRoleRequestType;
    updatedById: number;
  }) {
    const existing = await this.roleRepository.findById(id);
    if (!existing) throw RoleErrors.NotFound();

    // Prevent renaming base roles
    if (
      BASE_ROLE_NAMES.has(existing.name) &&
      data.name &&
      data.name !== existing.name
    ) {
      throw RoleErrors.IsBaseRole();
    }

    // Prevent deactivating Admin role (Bài 101)
    if (existing.name === RoleName.Admin && data.isActive === false) {
      throw RoleErrors.IsBaseRole();
    }

    try {
      const role = await this.roleRepository.update({
        id,
        data,
        updatedById,
      });
      void this.invalidateRoleCache();
      this.logger.log(`Role updated: ${id}`);
      return role;
    } catch (error) {
      if (isNotFoundPrismaError(error)) throw RoleErrors.NotFound();
      if (isUniqueConstraintPrismaError(error))
        throw RoleErrors.AlreadyExists();
      throw error;
    }
  }

  /**
   * Soft-delete a role.
   * Guards: cannot delete base roles; cannot delete roles with active users.
   */
  async deleteRole({ id, deletedById }: { id: number; deletedById: number }) {
    const existing = await this.roleRepository.findById(id);
    if (!existing) throw RoleErrors.NotFound();

    // Prevent deleting base roles (Bài 99)
    if (BASE_ROLE_NAMES.has(existing.name)) {
      throw RoleErrors.IsBaseRole();
    }

    // Prevent deleting roles with active users
    const userCount = await this.roleRepository.countUsersByRole(id);
    if (userCount > 0) {
      throw RoleErrors.HasUsers();
    }

    try {
      await this.roleRepository.delete({ id, deletedById });
      void this.invalidateRoleCache();
      this.logger.log(`Role deleted: ${id}`);
    } catch (error) {
      if (isNotFoundPrismaError(error)) throw RoleErrors.NotFound();
      throw error;
    }
  }

  // ─── Permission Assignment ─────────────────────────────────────────

  /**
   * Replace the permission set for a role (Bài 96 pattern).
   * Validates all permissionIds exist and are not soft-deleted.
   */
  async setRolePermissions({
    roleId,
    data,
    updatedById,
  }: {
    roleId: number;
    data: AssignPermissionsRequestType;
    updatedById: number;
  }) {
    const existing = await this.roleRepository.findById(roleId);
    if (!existing) throw RoleErrors.NotFound();

    try {
      const role = await this.roleRepository.setPermissions(
        roleId,
        data.permissionIds,
        updatedById,
      );

      void this.invalidateRoleCache();
      this.logger.log(
        `Permissions updated for role ${roleId}: ${data.permissionIds.length} permissions`,
      );

      return role;
    } catch (error) {
      if (isNotFoundPrismaError(error)) throw RoleErrors.PermissionNotFound();
      throw error;
    }
  }

  // ─── Cache Helpers ─────────────────────────────────────────────────

  private async invalidateRoleCache() {
    await this.cacheService.invalidateByPrefix(CACHE_KEYS.role.PREFIX);
  }
}
