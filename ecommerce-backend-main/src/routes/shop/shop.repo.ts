import { Injectable } from '@nestjs/common';
import { RoleName } from 'src/shared/foundation';
import { PrismaService } from 'src/shared/platform';
import { ShopType } from './shop.model';
import { RegisterShopRequestType, UpdateShopRequestType } from './dto';

@Injectable()
export class ShopRepository {
  constructor(private readonly prismaService: PrismaService) {}

  /** Find shop by ID */
  async findById(id: number): Promise<ShopType | null> {
    return this.prismaService.shop.findUnique({
      where: { id, deletedAt: null },
    }) as Promise<ShopType | null>;
  }

  /** Find shop by user ID (each user can have at most one shop) */
  async findByUserId(userId: number): Promise<ShopType | null> {
    return this.prismaService.shop.findUnique({
      where: { userId, deletedAt: null },
    }) as Promise<ShopType | null>;
  }

  /** Check if user already has a shop */
  async existsByUserId(userId: number): Promise<boolean> {
    const count = await this.prismaService.shop.count({
      where: { userId, deletedAt: null },
    });
    return count > 0;
  }

  /** Create a new shop */
  async create(
    userId: number,
    data: RegisterShopRequestType,
    ghnShopId: number | null,
  ): Promise<ShopType> {
    return this.prismaService.shop.create({
      data: {
        userId,
        name: data.name,
        phoneNumber: data.phoneNumber,
        email: data.email || null,
        provinceId: data.provinceId,
        provinceName: data.provinceName,
        districtId: data.districtId,
        districtName: data.districtName,
        wardCode: data.wardCode,
        wardName: data.wardName,
        detail: data.detail,
        ghnShopId,
      },
    }) as Promise<ShopType>;
  }

  /** Update shop fields */
  async update(
    id: number,
    data: UpdateShopRequestType & { ghnShopId?: number | null },
  ): Promise<ShopType> {
    return this.prismaService.shop.update({
      where: { id, deletedAt: null },
      data,
    }) as Promise<ShopType>;
  }

  /** Get user role names for seller validation */
  async getUserRoleNames(userId: number): Promise<string[]> {
    const user = await this.prismaService.user.findUnique({
      where: { id: userId, deletedAt: null },
      select: {
        role: { select: { name: true } },
        userRoles: {
          where: {
            role: {
              deletedAt: null,
            },
          },
          select: {
            role: {
              select: {
                name: true,
              },
            },
          },
        },
      },
    });

    const roleNames = new Set<string>();
    if (user?.role?.name) {
      roleNames.add(user.role.name);
    }

    for (const assignment of user?.userRoles ?? []) {
      if (assignment.role?.name) {
        roleNames.add(assignment.role.name);
      }
    }

    return Array.from(roleNames);
  }

  /** Update user primary role and keep the assignment history in UserRole */
  async updateUserRole(userId: number, roleId: number): Promise<void> {
    await this.prismaService.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: userId },
        data: { roleId },
      });

      await tx.userRole.createMany({
        data: [
          {
            userId,
            roleId,
            assignedById: userId,
          },
        ],
        skipDuplicates: true,
      });
    });
  }

  /** Find seller role ID */
  async findSellerRoleId(): Promise<number | null> {
    const role = await this.prismaService.role.findFirst({
      where: { name: RoleName.Seller, deletedAt: null },
      select: { id: true },
    });
    return role?.id ?? null;
  }
}
