import { Injectable, Logger } from '@nestjs/common';

import { CACHE_KEYS, CACHE_TTL, RoleName } from 'src/shared/foundation';
import { CacheService, GhnService } from 'src/shared/platform';

import { ShopRepository } from './shop.repo';
import { ShopErrors } from './shop.exception';
import { RegisterShopRequestType, UpdateShopRequestType } from './dto';

@Injectable()
export class ShopService {
  private readonly logger = new Logger(ShopService.name);

  constructor(
    private readonly shopRepo: ShopRepository,
    private readonly ghnService: GhnService,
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

  /**
   * Register a new shop (seller registration).
   * Flow:
   *   1. Validate user doesn't already have a shop
   *   2. Upgrade user role to Seller if currently Client
   *   3. Create GHN shop (pickup point)
   *   4. Save shop in DB with GHN shop ID
   */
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

    // Create shop on GHN
    const ghnShopId = await this.ghnService.createShop({
      district_id: data.districtId,
      ward_code: data.wardCode,
      name: data.name,
      phone: data.phoneNumber,
      address: `${data.detail}, ${data.wardName}, ${data.districtName}, ${data.provinceName}`,
    });

    if (ghnShopId === null) {
      this.logger.warn(
        `GHN shop creation failed for userId=${userId}, proceeding without GHN ID`,
      );
    }

    // Create shop in DB
    const shop = await this.shopRepo.create(userId, data, ghnShopId);

    void this.invalidateShopCache(userId, shop.id);
    this.logger.log(
      `Shop registered: shopId=${shop.id} userId=${userId} ghnShopId=${ghnShopId}`,
    );

    return shop;
  }

  /**
   * Update shop info.
   * If address fields change (provinceId, districtId, or wardCode), creates a new GHN shop.
   */
  async updateShop({
    data,
    userId,
  }: {
    data: UpdateShopRequestType;
    userId: number;
  }) {
    const shop = await this.shopRepo.findByUserId(userId);
    if (!shop) throw ShopErrors.NotFound();

    // Check if address changed — need new GHN shop
    const addressChanged =
      (data.provinceId !== undefined && data.provinceId !== shop.provinceId) ||
      (data.districtId !== undefined && data.districtId !== shop.districtId) ||
      (data.wardCode !== undefined && data.wardCode !== shop.wardCode);

    let ghnShopId = shop.ghnShopId;

    if (addressChanged) {
      // Build full address data: merge existing with updates
      const mergedDistrictId = data.districtId ?? shop.districtId;
      const mergedWardCode = data.wardCode ?? shop.wardCode;
      const mergedName = data.name ?? shop.name;
      const mergedPhone = data.phoneNumber ?? shop.phoneNumber;
      const mergedDetail = data.detail ?? shop.detail;
      const mergedWardName = data.wardName ?? shop.wardName;
      const mergedDistrictName = data.districtName ?? shop.districtName;
      const mergedProvinceName = data.provinceName ?? shop.provinceName;

      const newGhnShopId = await this.ghnService.createShop({
        district_id: mergedDistrictId,
        ward_code: mergedWardCode,
        name: mergedName,
        phone: mergedPhone,
        address: `${mergedDetail}, ${mergedWardName}, ${mergedDistrictName}, ${mergedProvinceName}`,
      });

      if (newGhnShopId !== null) {
        ghnShopId = newGhnShopId;
        this.logger.log(
          `New GHN shop created for updated address: shopId=${shop.id} ghnShopId=${newGhnShopId}`,
        );
      } else {
        this.logger.warn(
          `GHN shop creation failed during address update for shopId=${shop.id}`,
        );
      }
    }

    // Build update data with optional GHN shop ID
    const updateData: UpdateShopRequestType & { ghnShopId?: number | null } =
      addressChanged && ghnShopId !== shop.ghnShopId
        ? { ...data, ghnShopId }
        : data;

    const updated = await this.shopRepo.update(shop.id, updateData);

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
