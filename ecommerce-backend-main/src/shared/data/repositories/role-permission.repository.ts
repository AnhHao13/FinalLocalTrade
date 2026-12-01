import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../platform/services';

interface RolePermissionRecord {
  path: string;
  method: string;
}

interface ActiveRoleWithPermissions {
  id: number;
  permissions: RolePermissionRecord[];
}

@Injectable()
export class RolePermissionRepository {
  constructor(private readonly prismaService: PrismaService) {}

  findActiveRolesWithPermissions(
    roleIds: number[],
  ): Promise<ActiveRoleWithPermissions[]> {
    return this.prismaService.role.findMany({
      where: {
        id: { in: roleIds },
        deletedAt: null,
        isActive: true,
      },
      select: {
        id: true,
        permissions: {
          where: { deletedAt: null },
          select: { path: true, method: true },
        },
      },
    });
  }
}
