import { Injectable } from '@nestjs/common';

import { PrismaService } from 'src/shared/platform';
import { UserAddressType } from './user-address.model';
import {
  CreateUserAddressRequestType,
  UpdateUserAddressRequestType,
} from './dto';
import { UserAddressErrors } from './user-address.exception';

@Injectable()
export class UserAddressRepository {
  constructor(private readonly prismaService: PrismaService) {}

  /**
   * Find all non-deleted addresses for a user, ordered by isDefault desc then createdAt desc.
   */
  findByUserId(userId: number): Promise<UserAddressType[]> {
    return this.prismaService.userAddress.findMany({
      where: { userId, deletedAt: null },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    }) as Promise<UserAddressType[]>;
  }

  /**
   * Find a specific address by ID, scoped to the user.
   */
  findById(userId: number, addressId: number): Promise<UserAddressType | null> {
    return this.prismaService.userAddress.findFirst({
      where: { id: addressId, userId, deletedAt: null },
    }) as Promise<UserAddressType | null>;
  }

  /**
   * Count non-deleted addresses for a user.
   */
  countByUserId(userId: number): Promise<number> {
    return this.prismaService.userAddress.count({
      where: { userId, deletedAt: null },
    });
  }

  /**
   * Create a new address for a user within a transaction.
   * Includes count check to prevent race conditions on the address limit.
   * Returns null if the limit is exceeded.
   */
  async create(
    userId: number,
    data: CreateUserAddressRequestType,
    maxAddresses: number,
  ): Promise<UserAddressType | null> {
    return this.prismaService.$transaction(async (tx) => {
      const count = await tx.userAddress.count({
        where: { userId, deletedAt: null },
      });
      if (count >= maxAddresses) return null;

      return tx.userAddress.create({
        data: { ...data, userId },
      });
    }) as Promise<UserAddressType | null>;
  }

  /**
   * Update an existing address. Only updates provided fields (partial).
   * Scoped to userId and non-deleted records.
   */
  async update(
    userId: number,
    addressId: number,
    data: UpdateUserAddressRequestType,
  ): Promise<UserAddressType> {
    // findFirst + update because Prisma doesn't support compound where on .update()
    const address = await this.prismaService.userAddress.findFirst({
      where: { id: addressId, userId, deletedAt: null },
      select: { id: true },
    });
    if (!address) throw UserAddressErrors.NotFound();

    return this.prismaService.userAddress.update({
      where: { id: address.id },
      data,
    }) as Promise<UserAddressType>;
  }

  /**
   * Soft-delete an address, scoped to userId with audit trail.
   */
  async softDelete(
    userId: number,
    addressId: number,
    deletedById: number,
  ): Promise<UserAddressType> {
    const address = await this.prismaService.userAddress.findFirst({
      where: { id: addressId, userId, deletedAt: null },
      select: { id: true },
    });
    if (!address) throw UserAddressErrors.NotFound();

    return this.prismaService.userAddress.update({
      where: { id: address.id },
      data: { deletedAt: new Date(), deletedById },
    }) as Promise<UserAddressType>;
  }

  /**
   * Set a specific address as default.
   * Atomically clears other defaults and sets the new one via transaction.
   * Scoped to userId and non-deleted records.
   */
  async setDefault(
    userId: number,
    addressId: number,
  ): Promise<UserAddressType> {
    return this.prismaService.$transaction(async (tx) => {
      await tx.userAddress.updateMany({
        where: { userId, isDefault: true, deletedAt: null },
        data: { isDefault: false },
      });

      // Scope the update to userId + not deleted
      const address = await tx.userAddress.findFirst({
        where: { id: addressId, userId, deletedAt: null },
        select: { id: true },
      });
      if (!address) throw UserAddressErrors.NotFound();

      return tx.userAddress.update({
        where: { id: address.id },
        data: { isDefault: true },
      });
    }) as Promise<UserAddressType>;
  }

  /**
   * Create a new address and set it as default within a single transaction.
   * Clears existing defaults before creating.
   * Includes count check to prevent race conditions on the address limit.
   * Returns null if the limit is exceeded.
   */
  async createAsDefault(
    userId: number,
    data: CreateUserAddressRequestType,
    maxAddresses: number,
  ): Promise<UserAddressType | null> {
    return this.prismaService.$transaction(async (tx) => {
      const count = await tx.userAddress.count({
        where: { userId, deletedAt: null },
      });
      if (count >= maxAddresses) return null;

      await tx.userAddress.updateMany({
        where: { userId, isDefault: true, deletedAt: null },
        data: { isDefault: false },
      });

      return tx.userAddress.create({
        data: { ...data, userId },
      });
    }) as Promise<UserAddressType | null>;
  }

  /**
   * Update an address and set it as default within a single transaction.
   * Clears existing defaults before updating.
   * Scoped to userId and non-deleted records.
   */
  async updateAsDefault(
    addressId: number,
    userId: number,
    data: UpdateUserAddressRequestType,
  ): Promise<UserAddressType> {
    return this.prismaService.$transaction(async (tx) => {
      await tx.userAddress.updateMany({
        where: { userId, isDefault: true, deletedAt: null },
        data: { isDefault: false },
      });

      // Scope the update to userId + not deleted
      const address = await tx.userAddress.findFirst({
        where: { id: addressId, userId, deletedAt: null },
        select: { id: true },
      });
      if (!address) throw UserAddressErrors.NotFound();

      return tx.userAddress.update({
        where: { id: address.id },
        data,
      });
    }) as Promise<UserAddressType>;
  }
}
