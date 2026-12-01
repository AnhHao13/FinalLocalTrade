import { Injectable } from '@nestjs/common';

import {
  SocialProvider,
  TypeOfVerificationCode,
  UserStatus,
  PLACEHOLDER_EMAIL,
} from 'src/shared/foundation';
import { UserType } from 'src/shared/data';
import { PrismaService } from 'src/shared/platform';
import { TransactionResult } from 'src/shared/foundation';

import {
  AuthenticatedUserType,
  DeviceType,
  RefreshTokenType,
  SocialAccountType,
  VerificationCodeType,
} from './auth.model';
import { AuthErrors } from './auth.exception';

@Injectable()
export class AuthRepository {
  constructor(private readonly prismaService: PrismaService) {}

  private get authenticatedUserInclude() {
    return {
      role: true,
      userRoles: {
        include: {
          role: true,
        },
      },
    } as const;
  }

  async createUser(
    user: Pick<
      UserType,
      'email' | 'name' | 'phoneNumber' | 'password' | 'roleId'
    >,
  ): Promise<Omit<UserType, 'password' | 'totpSecret'>> {
    return await this.prismaService.user.create({
      data: {
        ...user,
        userRoles: {
          create: {
            roleId: user.roleId,
          },
        },
      },
      omit: { password: true, totpSecret: true },
    });
  }

  async createUserIncludeRole(
    user: Pick<
      UserType,
      | 'email'
      | 'name'
      | 'phoneNumber'
      | 'password'
      | 'roleId'
      | 'avatar'
      | 'status'
    >,
  ): Promise<AuthenticatedUserType> {
    return await this.prismaService.user.create({
      data: {
        ...user,
        userRoles: {
          create: {
            roleId: user.roleId,
          },
        },
      },
      include: this.authenticatedUserInclude,
    });
  }

  async createVerificationCode(
    data: Pick<VerificationCodeType, 'email' | 'code' | 'type' | 'expiresAt'>,
  ): Promise<VerificationCodeType> {
    return this.prismaService.verificationCode.upsert({
      where: {
        email_type: {
          email: data.email,
          type: data.type,
        },
      },
      update: {
        code: data.code,
        expiresAt: data.expiresAt,
      },
      create: data,
    });
  }

  async findUniqueUserIncludeRole(
    uniqueValue: { id: number } | { email: string },
  ): Promise<AuthenticatedUserType | null> {
    return this.prismaService.user.findFirst({
      where: { ...uniqueValue, deletedAt: null },
      include: this.authenticatedUserInclude,
    });
  }

  async findUniqueVerificationCode(
    uniqueValue:
      | { id: number }
      | { email: string; type: TypeOfVerificationCode }
      | { email: string; code: string; type: TypeOfVerificationCode },
  ): Promise<VerificationCodeType | null> {
    if ('id' in uniqueValue) {
      return this.prismaService.verificationCode.findUnique({
        where: { id: uniqueValue.id },
      });
    }

    if ('code' in uniqueValue) {
      return this.prismaService.verificationCode.findFirst({
        where: {
          email: uniqueValue.email,
          code: uniqueValue.code,
          type: uniqueValue.type,
        },
      });
    }

    return this.prismaService.verificationCode.findUnique({
      where: {
        email_type: { email: uniqueValue.email, type: uniqueValue.type },
      },
    });
  }

  deleteVerificationCode(
    uniqueValue:
      | { id: number }
      | { email: string; type: TypeOfVerificationCode },
  ): Promise<VerificationCodeType> {
    if ('id' in uniqueValue) {
      return this.prismaService.verificationCode.delete({
        where: { id: uniqueValue.id },
      });
    } else {
      return this.prismaService.verificationCode.delete({
        where: {
          email_type: { email: uniqueValue.email, type: uniqueValue.type },
        },
      });
    }
  }

  async upsertRefreshToken(data: {
    userId: number;
    deviceId: number;
    token: string;
    expiresAt: Date;
  }) {
    return this.prismaService.refreshToken.upsert({
      where: {
        deviceId: data.deviceId,
      },
      update: {
        token: data.token,
        expiresAt: data.expiresAt,
        createdAt: new Date(),
      },
      create: {
        userId: data.userId,
        deviceId: data.deviceId,
        token: data.token,
        expiresAt: data.expiresAt,
      },
    });
  }

  async upsertDevice(
    data: Pick<DeviceType, 'userId' | 'userAgent' | 'ip'>,
  ): Promise<{ id: number }> {
    return this.prismaService.device.upsert({
      where: {
        userId_userAgent: {
          userId: data.userId,
          userAgent: data.userAgent,
        },
      },
      update: {
        ip: data.ip,
        isActive: true,
      },
      create: {
        userId: data.userId,
        userAgent: data.userAgent,
        ip: data.ip,
        isActive: true,
      },
      select: { id: true },
    });
  }

  async findUniqueRefreshTokenIncludeUserRole(uniqueValue: {
    token: string;
  }): Promise<(RefreshTokenType & { user: AuthenticatedUserType }) | null> {
    return this.prismaService.refreshToken.findUnique({
      where: uniqueValue,
      include: {
        user: {
          include: this.authenticatedUserInclude,
        },
      },
    });
  }

  async updateDevice(
    deviceId: number,
    data: Partial<DeviceType>,
  ): Promise<DeviceType> {
    return this.prismaService.device.update({
      where: { id: deviceId },
      data,
    });
  }

  async deleteRefreshToken(uniqueValue: { token: string }) {
    return this.prismaService.refreshToken.delete({
      where: uniqueValue,
    });
  }

  updateUser(
    where: { id: number } | { email: string },
    data: Partial<Omit<UserType, 'id'>>,
  ): Promise<UserType> {
    return this.prismaService.user.update({
      where,
      data,
    });
  }

  async registerUserTransaction(data: {
    email: string;
    name: string;
    phoneNumber: string;
    hashedPassword: string;
    roleId: number;
  }): Promise<TransactionResult<Omit<UserType, 'password' | 'totpSecret'>>> {
    return this.prismaService.executeTransaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: data.email,
          name: data.name,
          phoneNumber: data.phoneNumber,
          password: data.hashedPassword,
          roleId: data.roleId,
          status: UserStatus.ACTIVE, // OTP verification already proves email ownership
          userRoles: {
            create: {
              roleId: data.roleId,
            },
          },
        },
        omit: { password: true, totpSecret: true },
      });

      await tx.verificationCode.delete({
        where: {
          email_type: {
            email: data.email,
            type: TypeOfVerificationCode.REGISTER,
          },
        },
      });

      return user;
    });
  }

  async refreshTokenTransaction(data: {
    deviceId: number;
    refreshToken: string;
    ip: string;
    userAgent: string;
  }): Promise<
    TransactionResult<{
      deviceId: number;
      roleId: number;
      roleName: string;
      roleIds: number[];
      roleNames: string[];
    }>
  > {
    return this.prismaService.executeTransaction(async (tx) => {
      const foundToken = await tx.refreshToken.findUnique({
        where: { token: data.refreshToken },
        include: {
          user: {
            include: this.authenticatedUserInclude,
          },
        },
      });

      if (!foundToken) throw AuthErrors.RefreshTokenRevoked();

      await tx.device.update({
        where: { id: foundToken.deviceId },
        data: { ip: data.ip, userAgent: data.userAgent, isActive: true },
      });

      await tx.refreshToken.delete({ where: { token: data.refreshToken } });

      const roleAssignments = foundToken.user.userRoles.length
        ? foundToken.user.userRoles
        : [{ roleId: foundToken.user.role.id, role: foundToken.user.role }];

      return {
        deviceId: foundToken.deviceId,
        roleId: foundToken.user.roleId,
        roleName: foundToken.user.role.name,
        roleIds: Array.from(
          new Set(roleAssignments.map((assignment) => assignment.roleId)),
        ),
        roleNames: Array.from(
          new Set(roleAssignments.map((assignment) => assignment.role.name)),
        ),
      };
    });
  }

  async forgotPasswordTransaction(data: {
    userId: number;
    email: string;
    hashedPassword: string;
  }): Promise<TransactionResult<boolean>> {
    return this.prismaService.executeTransaction(async (tx) => {
      await tx.user.update({
        where: { id: data.userId },
        data: { password: data.hashedPassword },
      });

      await tx.verificationCode.delete({
        where: {
          email_type: {
            email: data.email,
            type: TypeOfVerificationCode.FORGOT_PASSWORD,
          },
        },
      });

      await tx.refreshToken.deleteMany({ where: { userId: data.userId } });

      return true;
    });
  }

  // ──────────────────────────────────────────────
  // Phone Login
  // ──────────────────────────────────────────────

  /**
   * Find first user by phone number.
   * Prioritizes real users (non-placeholder email) over phone-only placeholders.
   * Note: phoneNumber is not unique in schema, so we use findFirst.
   */
  async findUserByPhoneNumber(
    phoneNumber: string,
  ): Promise<AuthenticatedUserType | null> {
    // Prefer real users (email NOT placeholder) over auto-created placeholders
    const realUser = await this.prismaService.user.findFirst({
      where: {
        phoneNumber,
        deletedAt: null,
        NOT: { email: { endsWith: PLACEHOLDER_EMAIL.PHONE_DOMAIN } },
      },
      include: this.authenticatedUserInclude,
    });

    if (realUser) return realUser;

    // Fall back to phone-only placeholder
    return this.prismaService.user.findFirst({
      where: { phoneNumber, deletedAt: null },
      include: this.authenticatedUserInclude,
    });
  }

  /**
   * Find the phone-only placeholder user for a phone number.
   * Only matches auto-created accounts with placeholder email.
   */
  async findPhonePlaceholderUser(
    phoneNumber: string,
  ): Promise<AuthenticatedUserType | null> {
    return this.prismaService.user.findFirst({
      where: {
        phoneNumber,
        deletedAt: null,
        email: { endsWith: PLACEHOLDER_EMAIL.PHONE_DOMAIN },
      },
      include: this.authenticatedUserInclude,
    });
  }

  /**
   * Create a phone-only user with auto-generated placeholder email.
   * Used for offline POS customers who login via phone for the first time.
   */
  async createPhoneUser(data: {
    phoneNumber: string;
    name: string;
    hashedPassword: string;
    email: string;
    roleId: number;
  }): Promise<AuthenticatedUserType> {
    return this.prismaService.user.create({
      data: {
        email: data.email,
        name: data.name,
        phoneNumber: data.phoneNumber,
        password: data.hashedPassword,
        roleId: data.roleId,
        status: UserStatus.ACTIVE,
        userRoles: {
          create: {
            roleId: data.roleId,
          },
        },
      },
      include: this.authenticatedUserInclude,
    });
  }

  // ──────────────────────────────────────────────
  // Social Accounts
  // ──────────────────────────────────────────────

  async findSocialAccount(
    provider: SocialProvider,
    providerId: string,
  ): Promise<(SocialAccountType & { user: AuthenticatedUserType }) | null> {
    const result = await this.prismaService.socialAccount.findUnique({
      where: {
        provider_providerId: { provider, providerId },
      },
      include: {
        user: {
          include: this.authenticatedUserInclude,
        },
      },
    });

    // Filter out soft-deleted users at application level
    if (result && result.user.deletedAt !== null) return null;
    return result;
  }

  upsertSocialAccount(data: {
    provider: SocialProvider;
    providerId: string;
    userId: number;
    email?: string | null;
    name?: string | null;
    avatar?: string | null;
  }): Promise<SocialAccountType> {
    return this.prismaService.socialAccount.upsert({
      where: {
        provider_providerId: {
          provider: data.provider,
          providerId: data.providerId,
        },
      },
      update: {
        email: data.email,
        name: data.name,
        avatar: data.avatar,
      },
      create: {
        provider: data.provider,
        providerId: data.providerId,
        userId: data.userId,
        email: data.email,
        name: data.name,
        avatar: data.avatar,
      },
    });
  }

  findSocialAccountsByUserId(userId: number): Promise<SocialAccountType[]> {
    return this.prismaService.socialAccount.findMany({
      where: { userId },
    });
  }

  /**
   * Merge a phone-only placeholder user into a real email user.
   * Transfers orders, cart items, reviews, devices from placeholder → real user,
   * then soft-deletes the placeholder.
   *
   * Handles unique constraint conflicts:
   * - CartItem @@unique([userId, skuId]): merges quantities for overlapping SKUs
   * - Device @@unique([userId, userAgent]): drops duplicate devices
   *
   * Critical for: offline POS customer registers phone → later links to email account.
   */
  async mergePhoneUserIntoEmailUser(
    placeholderUserId: number,
    realUserId: number,
  ): Promise<TransactionResult<boolean>> {
    return this.prismaService.executeTransaction(async (tx) => {
      // ── Orders ──
      await tx.order.updateMany({
        where: { userId: placeholderUserId },
        data: { userId: realUserId },
      });

      // ── Cart Items (handle @@unique([userId, skuId]) conflicts) ──
      const [placeholderCart, realUserCart] = await Promise.all([
        tx.cartItem.findMany({ where: { userId: placeholderUserId } }),
        tx.cartItem.findMany({ where: { userId: realUserId } }),
      ]);

      const realUserSkuIds = new Set(realUserCart.map((item) => item.skuId));

      // Overlapping SKUs: add placeholder quantity to real user's cart, then delete placeholder's item
      const overlappingItems = placeholderCart.filter((item) =>
        realUserSkuIds.has(item.skuId),
      );
      for (const item of overlappingItems) {
        const realItem = realUserCart.find((r) => r.skuId === item.skuId)!;
        await tx.cartItem.update({
          where: { id: realItem.id },
          data: { quantity: realItem.quantity + item.quantity },
        });
        await tx.cartItem.delete({ where: { id: item.id } });
      }

      // Non-overlapping SKUs: transfer to real user
      const nonOverlappingItems = placeholderCart.filter(
        (item) => !realUserSkuIds.has(item.skuId),
      );
      if (nonOverlappingItems.length > 0) {
        await tx.cartItem.updateMany({
          where: {
            id: { in: nonOverlappingItems.map((item) => item.id) },
          },
          data: { userId: realUserId },
        });
      }

      // ── Reviews ──
      // Review @@unique([orderId, productId]) — no conflict since orders were already transferred
      // and placeholder's reviews reference placeholder's (now real user's) orders
      await tx.review.updateMany({
        where: { userId: placeholderUserId },
        data: { userId: realUserId },
      });

      // ── Devices (handle @@unique([userId, userAgent]) conflicts) ──
      const [placeholderDevices, realUserDevices] = await Promise.all([
        tx.device.findMany({ where: { userId: placeholderUserId } }),
        tx.device.findMany({ where: { userId: realUserId } }),
      ]);

      const realUserAgents = new Set(realUserDevices.map((d) => d.userAgent));

      // Duplicate userAgents: delete placeholder's device (real user already has it)
      const duplicateDeviceIds = placeholderDevices
        .filter((d) => realUserAgents.has(d.userAgent))
        .map((d) => d.id);
      if (duplicateDeviceIds.length > 0) {
        // Cascade deletes associated refresh tokens
        await tx.device.deleteMany({
          where: { id: { in: duplicateDeviceIds } },
        });
      }

      // Unique userAgents: transfer to real user
      const uniqueDeviceIds = placeholderDevices
        .filter((d) => !realUserAgents.has(d.userAgent))
        .map((d) => d.id);
      if (uniqueDeviceIds.length > 0) {
        await tx.device.updateMany({
          where: { id: { in: uniqueDeviceIds } },
          data: { userId: realUserId },
        });
      }

      // ── Roles ──
      const placeholderRoles = await tx.userRole.findMany({
        where: { userId: placeholderUserId },
        select: { roleId: true, assignedById: true },
      });
      if (placeholderRoles.length > 0) {
        await tx.userRole.createMany({
          data: placeholderRoles.map((item) => ({
            userId: realUserId,
            roleId: item.roleId,
            assignedById: item.assignedById,
          })),
          skipDuplicates: true,
        });
      }

      // ── Cleanup ──
      // Delete any remaining refresh tokens for the placeholder
      await tx.refreshToken.deleteMany({
        where: { userId: placeholderUserId },
      });

      // Soft-delete the placeholder user
      await tx.user.update({
        where: { id: placeholderUserId },
        data: { deletedAt: new Date(), status: UserStatus.INACTIVE },
      });

      return true;
    });
  }
}
