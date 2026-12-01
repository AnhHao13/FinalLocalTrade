import { Injectable } from '@nestjs/common';

import { BaseRepository } from 'src/shared/data';
import { PrismaService } from 'src/shared/platform';

import { RoleType, RoleWithPermissionsType } from './role.model';
import {
  CreateRoleRequestType,
  UpdateRoleRequestType,
  ROLE_ALLOWED_FILTER_FIELDS,
  ROLE_ALLOWED_SORT_FIELDS,
} from './dto';

@Injectable()
export class RoleRepository extends BaseRepository<
  RoleType,
  CreateRoleRequestType,
  UpdateRoleRequestType
> {
  protected readonly modelName = 'role';

  constructor(prismaService: PrismaService) {
    super(prismaService, {
      allowedFilterFields: ROLE_ALLOWED_FILTER_FIELDS,
      allowedSortFields: ROLE_ALLOWED_SORT_FIELDS,
    });
  }

  /** Include permissions on create so response matches RoleWithPermissionsSchema */
  override async create({
    data,
    createdById,
  }: {
    data: CreateRoleRequestType;
    createdById: number;
  }): Promise<RoleWithPermissionsType> {
    return this.prismaService.role.create({
      data: { ...data, createdById },
      include: {
        permissions: {
          where: { deletedAt: null },
          orderBy: { module: 'asc' },
        },
      },
    });
  }

  /** Include permissions on update so response matches RoleWithPermissionsSchema */
  override async update({
    id,
    data,
    updatedById,
  }: {
    id: number | string;
    data: UpdateRoleRequestType;
    updatedById: number;
  }): Promise<RoleWithPermissionsType> {
    return this.prismaService.role.update({
      where: { id: id as number, deletedAt: null },
      data: { ...data, updatedById },
      include: {
        permissions: {
          where: { deletedAt: null },
          orderBy: { module: 'asc' },
        },
      },
    });
  }

  /**
   * Find role by ID including its permissions (excluding soft-deleted ones).
   */
  async findByIdWithPermissions(
    id: number,
  ): Promise<RoleWithPermissionsType | null> {
    return this.prismaService.role.findUnique({
      where: { id, deletedAt: null },
      include: {
        permissions: {
          where: { deletedAt: null },
          orderBy: { module: 'asc' },
        },
      },
    });
  }

  /**
   * Find role by name (for uniqueness and base role checks).
   * Uses findFirst to allow filtering by deletedAt.
   */
  async findByName(name: string): Promise<RoleType | null> {
    return this.prismaService.role.findFirst({
      where: { name, deletedAt: null },
    });
  }

  /**
   * Replace the entire permission set of a role (atomic set operation).
   * Uses `set` to replace all existing permission connections.
   * Also updates the `updatedById` audit field in the same query.
   */
  async setPermissions(
    roleId: number,
    permissionIds: number[],
    updatedById: number,
  ): Promise<RoleWithPermissionsType> {
    return this.prismaService.role.update({
      where: { id: roleId, deletedAt: null },
      data: {
        permissions: {
          set: permissionIds.map((id) => ({ id })),
        },
        updatedById,
      },
      include: {
        permissions: {
          where: { deletedAt: null },
          orderBy: { module: 'asc' },
        },
      },
    });
  }

  /**
   * Count active users assigned to this role (for safe-delete check).
   */
  async countUsersByRole(roleId: number): Promise<number> {
    return this.prismaService.user.count({
      where: { roleId, deletedAt: null },
    });
  }

  /**
   * Get role with permissions for permission guard (used by cache layer).
   */
  async findRolePermissions(roleId: number): Promise<{
    isActive: boolean;
    permissions: { path: string; method: string }[];
  } | null> {
    return this.prismaService.role.findUnique({
      where: { id: roleId, deletedAt: null },
      select: {
        isActive: true,
        permissions: {
          where: { deletedAt: null },
          select: { path: true, method: true },
        },
      },
    });
  }
}
