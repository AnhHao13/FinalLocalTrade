import { Injectable } from '@nestjs/common';

import { BannerPlacement } from 'src/shared/foundation';
import { CreateBannerDto, GetBannersQueryDto, UpdateBannerDto } from './dto/banner.dto';
import { BannerRepository } from './banner.repo';
import { BannerErrors } from './banner.exception';

@Injectable()
export class BannerService {
  constructor(private readonly bannerRepo: BannerRepository) {}

  // ─── Public: active banners only, optionally by placement ────────────────

  getActiveBanners(query: GetBannersQueryDto) {
    return this.bannerRepo.findActiveBanners(query.placement as BannerPlacement);
  }

  // ─── Admin: all banners ──────────────────────────────────────────────────

  getAllBanners(query: GetBannersQueryDto) {
    return this.bannerRepo.findAllBanners(query.placement as BannerPlacement);
  }

  createBanner(dto: CreateBannerDto, userId: number) {
    return this.bannerRepo.createBanner(dto, userId);
  }

  async updateBanner(bannerId: number, dto: UpdateBannerDto) {
    await this.findOrThrow(bannerId);
    return this.bannerRepo.updateBanner(bannerId, dto);
  }

  async deleteBanner(bannerId: number) {
    await this.findOrThrow(bannerId);
    return this.bannerRepo.softDeleteBanner(bannerId);
  }

  private async findOrThrow(bannerId: number) {
    const banner = await this.bannerRepo.findBannerById(bannerId);
    if (!banner) throw BannerErrors.NotFound();
    return banner;
  }
}
