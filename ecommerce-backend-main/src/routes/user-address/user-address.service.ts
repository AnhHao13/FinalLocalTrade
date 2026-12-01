import { Injectable, Logger } from '@nestjs/common';

import {
  CACHE_KEYS,
  CACHE_TTL,
  MAX_USER_ADDRESSES,
} from 'src/shared/foundation';
import { CacheService } from 'src/shared/platform';

import { UserAddressRepository } from './user-address.repo';
import { UserAddressErrors } from './user-address.exception';
import {
  CreateUserAddressRequestType,
  UpdateUserAddressRequestType,
} from './dto';

@Injectable()
export class UserAddressService {
  private readonly logger = new Logger(UserAddressService.name);

  constructor(
    private readonly userAddressRepo: UserAddressRepository,
    private readonly cacheService: CacheService,
  ) {}

  /**
   * List all addresses for the authenticated user.
   * Default address is always first.
   */
  async getAddresses(userId: number) {
    return this.cacheService.getOrSet(
      CACHE_KEYS.userAddress.byUser(userId),
      () => this.userAddressRepo.findByUserId(userId),
      CACHE_TTL.MEDIUM,
    );
  }

  /**
   * Get a specific address by ID (scoped to user).
   */
  async getAddressById(userId: number, addressId: number) {
    const address = await this.cacheService.getOrSet(
      CACHE_KEYS.userAddress.byId(userId, addressId),
      () => this.userAddressRepo.findById(userId, addressId),
      CACHE_TTL.MEDIUM,
    );

    if (!address) throw UserAddressErrors.NotFound();

    return address;
  }

  /**
   * Create a new address for the user.
   * - Enforces MAX_USER_ADDRESSES limit (atomically within transaction)
   * - If isDefault=true or first address, auto-sets as default
   * - Uses transaction when clearing existing default
   */
  async createAddress(userId: number, data: CreateUserAddressRequestType) {
    // countByUserId is used only to determine default behavior, not for limit enforcement.
    // The limit check happens atomically inside the repo transaction to prevent race conditions.
    const count = await this.userAddressRepo.countByUserId(userId);

    const shouldBeDefault = data.isDefault || count === 0;
    const payload = { ...data, isDefault: shouldBeDefault };

    // Both paths include atomic count check inside the transaction
    const address =
      shouldBeDefault && count > 0
        ? await this.userAddressRepo.createAsDefault(
            userId,
            payload,
            MAX_USER_ADDRESSES,
          )
        : await this.userAddressRepo.create(
            userId,
            payload,
            MAX_USER_ADDRESSES,
          );

    if (!address) throw UserAddressErrors.LimitReached();

    this.invalidateCache(userId);
    this.logger.log(
      `Address created: userId=${userId}, addressId=${address.id}`,
    );

    return address;
  }

  /**
   * Update an existing address (partial update).
   * - If isDefault=true, atomically clears other defaults
   * - Cannot unset isDefault on the current default address
   */
  async updateAddress(
    userId: number,
    addressId: number,
    data: UpdateUserAddressRequestType,
  ) {
    const existing = await this.userAddressRepo.findById(userId, addressId);
    if (!existing) throw UserAddressErrors.NotFound();

    // Prevent removing default flag — user must set another address as default instead
    if (data.isDefault === false && existing.isDefault) {
      throw UserAddressErrors.CannotUnsetDefault();
    }

    // Transaction-safe default switch
    const updated =
      data.isDefault === true && !existing.isDefault
        ? await this.userAddressRepo.updateAsDefault(addressId, userId, data)
        : await this.userAddressRepo.update(userId, addressId, data);

    this.invalidateCache(userId);
    this.logger.log(
      `Address updated: userId=${userId}, addressId=${addressId}`,
    );

    return updated;
  }

  /**
   * Soft-delete an address.
   * Cannot delete the default address unless it's the last one.
   */
  async deleteAddress(userId: number, addressId: number) {
    const existing = await this.userAddressRepo.findById(userId, addressId);
    if (!existing) throw UserAddressErrors.NotFound();

    if (existing.isDefault) {
      const count = await this.userAddressRepo.countByUserId(userId);
      if (count > 1) throw UserAddressErrors.CannotDeleteDefault();
    }

    await this.userAddressRepo.softDelete(userId, addressId, userId);

    this.invalidateCache(userId);
    this.logger.log(
      `Address deleted: userId=${userId}, addressId=${addressId}`,
    );
  }

  /**
   * Set a specific address as the default.
   * Clears other defaults atomically via transaction.
   */
  async setDefaultAddress(userId: number, addressId: number) {
    const existing = await this.userAddressRepo.findById(userId, addressId);
    if (!existing) throw UserAddressErrors.NotFound();

    if (existing.isDefault) return existing;

    const updated = await this.userAddressRepo.setDefault(userId, addressId);

    this.invalidateCache(userId);
    this.logger.log(
      `Default address set: userId=${userId}, addressId=${addressId}`,
    );

    return updated;
  }

  /**
   * Invalidate all address-related caches for a user.
   * Fire-and-forget with error logging.
   */
  private invalidateCache(userId: number): void {
    this.cacheService
      .invalidateByPrefix(CACHE_KEYS.userAddress.byUser(userId))
      .catch((error) => {
        this.logger.warn(
          `Cache invalidation failed for userId=${userId}`,
          error,
        );
      });
  }
}
