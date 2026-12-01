import { Injectable } from '@nestjs/common';

import { CACHE_KEYS, CACHE_TTL } from 'src/shared/foundation';
import { CacheService, GhnService, GoongService } from 'src/shared/platform';

@Injectable()
export class AddressService {
  constructor(
    private readonly ghnService: GhnService,
    private readonly goongService: GoongService,
    private readonly cacheService: CacheService,
  ) {}

  // ─── GHN Master Data ──────────────────────────────────────────────

  /** Get all provinces — heavily cached since master data rarely changes */
  async getProvinces() {
    const data = await this.cacheService.getOrSet(
      CACHE_KEYS.ghnAddress.provinces(),
      () => this.ghnService.getProvinces(),
      CACHE_TTL.EXTRA_LONG, // 24 hours
    );

    return { data: data ?? [] };
  }

  /** Get districts by province ID — cached */
  async getDistricts(provinceId: number) {
    const data = await this.cacheService.getOrSet(
      CACHE_KEYS.ghnAddress.districts(provinceId),
      () => this.ghnService.getDistricts(provinceId),
      CACHE_TTL.EXTRA_LONG,
    );

    return { data: data ?? [] };
  }

  /** Get wards by district ID — cached */
  async getWards(districtId: number) {
    const data = await this.cacheService.getOrSet(
      CACHE_KEYS.ghnAddress.wards(districtId),
      () => this.ghnService.getWards(districtId),
      CACHE_TTL.EXTRA_LONG,
    );

    return { data: data ?? [] };
  }

  // ─── Goong Autocomplete ───────────────────────────────────────────

  /** Autocomplete address search via Goong API — short cached */
  async autocomplete(query: string, location?: string, limit?: number) {
    const data = await this.cacheService.getOrSet(
      CACHE_KEYS.goong.autocomplete(query, location, limit),
      () => this.goongService.autocomplete(query, location, limit),
      CACHE_TTL.MEDIUM, // 5 minutes
    );

    return { data: data ?? [] };
  }

  /** Get place detail by placeId via Goong API — long cached */
  async getPlaceDetail(placeId: string) {
    const data = await this.cacheService.getOrSet(
      CACHE_KEYS.goong.placeDetail(placeId),
      () => this.goongService.getPlaceDetail(placeId),
      CACHE_TTL.LONG, // 1 hour
    );

    return { data: data ?? null };
  }
}
