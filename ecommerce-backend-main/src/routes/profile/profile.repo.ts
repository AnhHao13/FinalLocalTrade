import { Injectable } from '@nestjs/common';

import { PrismaService } from 'src/shared/platform';
import { ProfileWithLanguageType, SocialAccountType } from './profile.model';
import { UpdateProfileRequestType } from './dto';
import { DeviceBriefType } from './dto';

const ROLE_SELECT = {
  id: true,
  name: true,
  description: true,
  isActive: true,
} as const;

const LANGUAGE_SELECT = {
  id: true,
  name: true,
} as const;

@Injectable()
export class ProfileRepository {
  constructor(private readonly prismaService: PrismaService) {}

  /**
   * Find user profile by ID with role and preferred language info, omitting sensitive fields.
   * Computes `twoFactorEnabled` from presence of totpSecret.
   */
  async findById(userId: number): Promise<ProfileWithLanguageType | null> {
    const user = await this.prismaService.user.findUnique({
      where: { id: userId, deletedAt: null },
      omit: { password: true, deletedAt: true, deletedById: true },
      include: {
        role: { select: ROLE_SELECT },
        preferredLanguage: { select: LANGUAGE_SELECT },
      },
    });
    if (!user) return null;
    const { totpSecret, ...rest } = user;
    return {
      ...rest,
      twoFactorEnabled: !!totpSecret,
    } as ProfileWithLanguageType;
  }

  /**
   * Update profile fields (name, avatar, dateOfBirth, gender, preferredLanguageId, phoneNumber).
   * Returns updated profile with role and language info.
   */
  async update(
    userId: number,
    data: UpdateProfileRequestType,
  ): Promise<ProfileWithLanguageType> {
    const user = await this.prismaService.user.update({
      where: { id: userId, deletedAt: null },
      data: { ...data, updatedById: userId },
      omit: { password: true, deletedAt: true, deletedById: true },
      include: {
        role: { select: ROLE_SELECT },
        preferredLanguage: { select: LANGUAGE_SELECT },
      },
    });
    const { totpSecret, ...rest } = user;
    return {
      ...rest,
      twoFactorEnabled: !!totpSecret,
    } as ProfileWithLanguageType;
  }

  /**
   * Find user with password for password verification.
   */
  async findByIdWithPassword(
    userId: number,
  ): Promise<{ id: number; password: string } | null> {
    return this.prismaService.user.findUnique({
      where: { id: userId, deletedAt: null },
      select: { id: true, password: true },
    });
  }

  /**
   * Update password only.
   */
  async updatePassword(userId: number, hashedPassword: string): Promise<void> {
    await this.prismaService.user.update({
      where: { id: userId },
      data: { password: hashedPassword, updatedById: userId },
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

  // ============ Devices ============

  /**
   * Get all devices for a user.
   */
  async getDevices(userId: number): Promise<DeviceBriefType[]> {
    return this.prismaService.device.findMany({
      where: { userId },
      select: {
        id: true,
        userAgent: true,
        ip: true,
        lastActive: true,
        createdAt: true,
        isActive: true,
      },
      orderBy: { lastActive: 'desc' },
    });
  }

  /**
   * Revoke a specific device and its refresh tokens.
   * Uses interactive transaction to avoid TOCTOU race condition.
   */
  async revokeDevice(userId: number, deviceId: number): Promise<boolean> {
    return this.prismaService.$transaction(async (tx) => {
      const device = await tx.device.findFirst({
        where: { id: deviceId, userId, isActive: true },
      });
      if (!device) return false;

      await tx.refreshToken.deleteMany({
        where: { deviceId },
      });
      await tx.device.update({
        where: { id: deviceId },
        data: { isActive: false },
      });

      return true;
    });
  }

  /**
   * Revoke all devices except current (delete all refresh tokens, mark all devices inactive).
   */
  async revokeAllDevices(userId: number): Promise<void> {
    await this.prismaService.$transaction([
      this.prismaService.refreshToken.deleteMany({
        where: { userId },
      }),
      this.prismaService.device.updateMany({
        where: { userId },
        data: { isActive: false },
      }),
    ]);
  }

  // ============ Linked Accounts ============

  /**
   * Get all social accounts linked to a user.
   */
  async findSocialAccounts(userId: number): Promise<SocialAccountType[]> {
    return this.prismaService.socialAccount.findMany({
      where: { userId },
      select: {
        id: true,
        provider: true,
        providerId: true,
        email: true,
        name: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
      },
      orderBy: { createdAt: 'asc' },
    });
  }

  /**
   * Find a specific social account by ID that belongs to a user.
   */
  async findSocialAccountById(
    userId: number,
    accountId: number,
  ): Promise<SocialAccountType | null> {
    return this.prismaService.socialAccount.findFirst({
      where: { id: accountId, userId },
      select: {
        id: true,
        provider: true,
        providerId: true,
        email: true,
        name: true,
        avatar: true,
        createdAt: true,
        updatedAt: true,
      },
    });
  }

  /**
   * Delete a social account link.
   */
  async deleteSocialAccount(accountId: number): Promise<void> {
    await this.prismaService.socialAccount.delete({
      where: { id: accountId },
    });
  }

  /**
   * Count the number of auth methods a user has (password + phone + social accounts).
   */
  async countAuthMethods(userId: number): Promise<number> {
    const [user, socialAccountCount] = await Promise.all([
      this.prismaService.user.findUnique({
        where: { id: userId },
        select: { password: true, phoneNumber: true },
      }),
      this.prismaService.socialAccount.count({
        where: { userId },
      }),
    ]);
    const hasPassword = !!user?.password;
    const hasPhone = !!user?.phoneNumber;
    return (hasPassword ? 1 : 0) + (hasPhone ? 1 : 0) + socialAccountCount;
  }

  // ============ Phone / Email Change ============

  async isPhoneInUse(
    phoneNumber: string,
    excludeUserId: number,
  ): Promise<boolean> {
    const count = await this.prismaService.user.count({
      where: {
        phoneNumber,
        deletedAt: null,
        NOT: { id: excludeUserId },
      },
    });
    return count > 0;
  }

  async isEmailInUse(email: string, excludeUserId: number): Promise<boolean> {
    const count = await this.prismaService.user.count({
      where: {
        email,
        deletedAt: null,
        NOT: { id: excludeUserId },
      },
    });
    return count > 0;
  }

  async updatePhoneNumber(
    userId: number,
    phoneNumber: string,
  ): Promise<ProfileWithLanguageType> {
    const user = await this.prismaService.user.update({
      where: { id: userId, deletedAt: null },
      data: { phoneNumber, updatedById: userId },
      omit: { password: true, deletedAt: true, deletedById: true },
      include: {
        role: { select: ROLE_SELECT },
        preferredLanguage: { select: LANGUAGE_SELECT },
      },
    });
    const { totpSecret, ...rest } = user;
    return {
      ...rest,
      twoFactorEnabled: !!totpSecret,
    } as ProfileWithLanguageType;
  }

  async updateEmail(
    userId: number,
    email: string,
  ): Promise<ProfileWithLanguageType> {
    const user = await this.prismaService.user.update({
      where: { id: userId, deletedAt: null },
      data: { email, updatedById: userId },
      omit: { password: true, deletedAt: true, deletedById: true },
      include: {
        role: { select: ROLE_SELECT },
        preferredLanguage: { select: LANGUAGE_SELECT },
      },
    });
    const { totpSecret, ...rest } = user;
    return {
      ...rest,
      twoFactorEnabled: !!totpSecret,
    } as ProfileWithLanguageType;
  }

  async getUserPhoneAndEmail(
    userId: number,
  ): Promise<{ phoneNumber: string; email: string } | null> {
    return this.prismaService.user.findUnique({
      where: { id: userId, deletedAt: null },
      select: { phoneNumber: true, email: true },
    });
  }
}
