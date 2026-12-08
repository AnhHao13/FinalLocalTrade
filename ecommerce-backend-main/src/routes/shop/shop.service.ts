import { Injectable, Logger } from '@nestjs/common';

import { CACHE_KEYS, CACHE_TTL, RoleName } from 'src/shared/foundation';
import { CacheService } from 'src/shared/platform';

import { ShopRepository } from './shop.repo';
import { ShopErrors } from './shop.exception';
import { RegisterShopRequestType, UpdateShopRequestType } from './dto';

@Injectable()
export class ShopService {
  private readonly logger = new Logger(ShopService.name);

  constructor(
    private readonly shopRepo: ShopRepository,
    private readonly cacheService: CacheService,
  ) {}

  // ─── Queries ───────────────────────────────────────────────────────

  /** Get the shop owned by the authenticated user */
  async getMyShop(userId: number) {
    const shop = await this.cacheService.getOrSet(
      CACHE_KEYS.shop.byUserId(userId),
      () => this.shopRepo.findByUserId(userId),
      CACHE_TTL.MEDIUM,
    );

    if (!shop) throw ShopErrors.NotFound();
    return shop;
  }

  // ─── Commands ──────────────────────────────────────────────────────

  async registerShop({
    data,
    userId,
  }: {
    data: RegisterShopRequestType;
    userId: number;
  }) {
    // Check if user already has a shop
    const existingShop = await this.shopRepo.existsByUserId(userId);
    if (existingShop) throw ShopErrors.AlreadyExists();

    // Upgrade role to Seller if needed
    await this.upgradeToSeller(userId);

    const shop = await this.shopRepo.create(userId, data, null);
    void this.invalidateShopCache(userId, shop.id);
    this.logger.log(`Shop registered: shopId=${shop.id} userId=${userId}`);

    return shop;
  }

  async updateShop({
    data,
    userId,
  }: {
    data: UpdateShopRequestType;
    userId: number;
  }) {
    const shop = await this.shopRepo.findByUserId(userId);
    if (!shop) throw ShopErrors.NotFound();

    const updated = await this.shopRepo.update(shop.id, data);

    void this.invalidateShopCache(userId, shop.id);
    this.logger.log(`Shop updated: shopId=${shop.id} userId=${userId}`);

    return updated;
  }

  // ─── Helpers ───────────────────────────────────────────────────────

  /** Upgrade user from Client to Seller role */
  private async upgradeToSeller(userId: number): Promise<void> {
    const roleNames = await this.shopRepo.getUserRoleNames(userId);

    // Already a seller or admin — no upgrade needed
    if (
      roleNames.includes(RoleName.Seller) ||
      roleNames.includes(RoleName.Admin)
    ) {
      return;
    }

    // Must be Client to register as seller
    if (!roleNames.includes(RoleName.Client)) {
      throw ShopErrors.NotSeller();
    }

    const sellerRoleId = await this.shopRepo.findSellerRoleId();
    if (!sellerRoleId) {
      this.logger.error('Seller role not found in database');
      throw ShopErrors.NotSeller();
    }

    await this.shopRepo.updateUserRole(userId, sellerRoleId);
    this.logger.log(`User ${userId} upgraded from Client to Seller`);
  }

  private async invalidateShopCache(userId: number, shopId: number) {
    await Promise.all([
      this.cacheService.invalidate(CACHE_KEYS.shop.byId(shopId)),
      this.cacheService.invalidate(CACHE_KEYS.shop.byUserId(userId)),
      // Also invalidate user cache since role may have changed
      this.cacheService.invalidate(CACHE_KEYS.user.profile(userId)),
      this.cacheService.invalidate(CACHE_KEYS.user.byId(userId)),
    ]);
  }
}
