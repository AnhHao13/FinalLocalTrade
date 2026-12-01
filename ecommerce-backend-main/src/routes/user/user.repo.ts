import { Injectable } from '@nestjs/common';

import { RoleName, UserStatus } from 'src/shared/foundation';
import { PrismaService } from 'src/shared/platform';
import {
  Filter,
  PaginatedResponse,
  PaginationQueryBuilder,
  PaginationWithSortType,
} from 'src/shared/http';
import { UserManagementType } from './user.model';
import { USER_ALLOWED_FILTER_FIELDS, USER_ALLOWED_SORT_FIELDS } from './dto';
import { UserErrors } from './user.exception';

const roleBriefSelect = {
  id: true,
  name: true,
  description: true,
  isActive: true,
} as const;

const userManagementInclude = {
  role: {
    select: roleBriefSelect,
  },
  userRoles: {
    where: {
      role: {
        deletedAt: null,
      },
    },
    select: {
      roleId: true,
      role: {
        select: roleBriefSelect,
      },
    },
  },
} as const;

@Injectable()
export class UserManagementRepository {
  constructor(private readonly prismaService: PrismaService) {}

  /**
   * Paginated list of users with role info.
   * Custom implementation (not BaseRepository) because we need `include` and `omit`.
   */
  async list(
    query: PaginationWithSortType,
    filters: Filter[] = [],
  ): Promise<PaginatedResponse<UserManagementType>> {
    const builder = new PaginationQueryBuilder({
      ...query,
      filters,
      allowedFilterFields: USER_ALLOWED_FILTER_FIELDS,
      allowedSortFields: USER_ALLOWED_SORT_FIELDS,
      baseWhere: { deletedAt: null },
    });

    const [items, totalItems] = await Promise.all([
      this.prismaService.user.findMany({
        where: builder.where,
        orderBy: builder.orderBy,
        skip: builder.skip,
        take: builder.take,
        omit: { password: true, totpSecret: true },
        include: userManagementInclude,
      }),
      this.prismaService.user.count({ where: builder.where }),
    ]);

    return builder.createResponse(
      items.map((item) => this.toUserManagement(item)),
      totalItems,
    );
  }

  /**
   * Find user by ID with role info (excluding sensitive fields).
   */
  async findById(id: number): Promise<UserManagementType | null> {
    const user = await this.prismaService.user.findUnique({
      where: { id, deletedAt: null },
      omit: { password: true, totpSecret: true },
      include: userManagementInclude,
    });

    return user ? this.toUserManagement(user) : null;
  }

  /**
   * Create a new user with hashed password.
   */
  async create(data: {
    email: string;
    name: string;
    phoneNumber: string;
    password: string;
    roleId: number;
    roleIds?: number[];
    avatar?: string | null;
    dateOfBirth?: Date;
    createdById: number;
  }): Promise<UserManagementType> {
    const user = await this.prismaService.user.create({
      data: {
        email: data.email,
        name: data.name,
        phoneNumber: data.phoneNumber,
        password: data.password,
        roleId: data.roleId,
        avatar: data.avatar || null,
        dateOfBirth: data.dateOfBirth ?? null,
        createdById: data.createdById,
        userRoles: {
          createMany: {
            data: this.buildAssignedRoleRows(
              this.normalizeAssignedRoleIds(data.roleId, data.roleIds),
              data.createdById,
            ),
          },
        },
      },
      omit: { password: true, totpSecret: true },
      include: userManagementInclude,
    });

    return this.toUserManagement(user);
  }

  /**
   * Update user fields (admin operation).
   */
  async update(
    id: number,
    data: Partial<{
      name: string;
      phoneNumber: string;
      avatar: string | null;
      roleId: number;
      assignedRoleIds: number[];
      status: UserStatus;
    }>,
    updatedById: number,
  ): Promise<UserManagementType> {
    return this.prismaService.$transaction(async (tx) => {
      const { assignedRoleIds, ...scalarData } = data;

      await tx.user.update({
        where: { id, deletedAt: null },
        data: { ...scalarData, updatedById },
      });

      if (assignedRoleIds) {
        const normalizedRoleIds = this.normalizeAssignedRoleIds(
          scalarData.roleId ?? assignedRoleIds[0],
          assignedRoleIds,
        );

        await tx.userRole.deleteMany({
          where: {
            userId: id,
            roleId: {
              notIn: normalizedRoleIds,
            },
          },
        });

        await tx.userRole.createMany({
          data: normalizedRoleIds.map((roleId) => ({
            userId: id,
            roleId,
            assignedById: updatedById,
          })),
          skipDuplicates: true,
        });
      }

      const user = await tx.user.findUnique({
        where: { id, deletedAt: null },
        omit: { password: true, totpSecret: true },
        include: userManagementInclude,
      });

      if (!user) {
        throw UserErrors.NotFound();
      }

      return this.toUserManagement(user);
    });
  }

  /**
   * Soft-delete a user.
   */
  async softDelete(id: number, deletedById: number): Promise<void> {
    await this.prismaService.user.update({
      where: { id, deletedAt: null },
      data: { deletedAt: new Date(), deletedById },
    });
  }

  /**
   * Check if a role exists and is active.
   * Used for validation before user create/update.
   */
  async findActiveRole(roleId: number): Promise<{ isActive: boolean } | null> {
    return this.prismaService.role.findUnique({
      where: { id: roleId, deletedAt: null },
      select: { isActive: true },
    });
  }

  async findActiveRoles(
    roleIds: number[],
  ): Promise<Array<{ id: number; name: string; isActive: boolean }>> {
    return this.prismaService.role.findMany({
      where: {
        id: { in: roleIds },
        deletedAt: null,
      },
      select: {
        id: true,
        name: true,
        isActive: true,
      },
    });
  }

  /**
   * Delete all refresh tokens for a user (force re-login on all devices).
   */
  async revokeAllSessions(userId: number): Promise<void> {
    await this.prismaService.refreshToken.deleteMany({
      where: { userId },
    });
  }

  /**
   * Find the Client role ID.
   * Used for POS quick-create to auto-assign Client role.
   */
  async findClientRoleId(): Promise<number | null> {
    const role = await this.prismaService.role.findFirst({
      where: { name: RoleName.Client, deletedAt: null },
      select: { id: true },
    });
    return role?.id ?? null;
  }

  /**
   * Check if a role ID belongs to the Admin role.
   * Used to prevent admin from modifying other admins or assigning Admin role.
   */
  async isAdminRole(roleId: number): Promise<boolean> {
    const role = await this.prismaService.role.findUnique({
      where: { id: roleId, deletedAt: null },
      select: { name: true },
    });
    return role?.name === RoleName.Admin;
  }

  /**
   * Find active user by phone number.
   * Used for uniqueness check in POS quick-create.
   */
  async findByPhone(phoneNumber: string): Promise<{ id: number } | null> {
    return this.prismaService.user.findFirst({
      where: { phoneNumber, deletedAt: null },
      select: { id: true },
    });
  }

  /**
   * Get the role name of a user by their ID.
   */
  async getUserRoleName(userId: number): Promise<string | null> {
    const user = await this.prismaService.user.findUnique({
      where: { id: userId, deletedAt: null },
      select: { role: { select: { name: true } } },
    });
    return user?.role?.name ?? null;
  }

  private normalizeAssignedRoleIds(
    primaryRoleId: number,
    roleIds: number[] = [],
  ): number[] {
    return Array.from(new Set([primaryRoleId, ...roleIds]));
  }

  private buildAssignedRoleRows(roleIds: number[], assignedById: number) {
    return roleIds.map((roleId) => ({
      roleId,
      assignedById,
    }));
  }

  private toUserManagement(
    user: {
      role: UserManagementType['role'];
      userRoles: Array<{
        roleId: number;
        role: UserManagementType['role'] | null;
      }>;
    } & Omit<UserManagementType, 'roleIds' | 'roles'>,
  ): UserManagementType {
    const roles: UserManagementType['roles'] = [];
    const seenRoleIds = new Set<number>();

    const pushRole = (role: UserManagementType['role'] | null | undefined) => {
      if (!role || seenRoleIds.has(role.id)) {
        return;
      }

      seenRoleIds.add(role.id);
      roles.push(role);
    };

    pushRole(user.role);
    for (const assignment of user.userRoles) {
      pushRole(assignment.role);
    }

    const rest = {
      ...user,
    };
    delete (rest as { userRoles?: unknown }).userRoles;

    return {
      ...rest,
      roleIds: roles.map((role) => role.id),
      roles,
    };
  }
}
