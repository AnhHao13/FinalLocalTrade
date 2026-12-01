import { Test, TestingModule } from '@nestjs/testing';
import { BannerService } from './banner.service';
import { BannerRepository } from './banner.repo';
import { BannerPlacement } from 'src/shared/foundation';

// ─── Mock Factory ─────────────────────────────────────────────────────────────

const buildBanner = (overrides = {}) => ({
  id: 1,
  title: 'Test Banner',
  imageUrl: 'https://cdn.example.com/banner.jpg',
  linkUrl: '/sale',
  placement: BannerPlacement.HOME_HERO,
  displayOrder: 1,
  isActive: true,
  startAt: null,
  endAt: null,
  deletedAt: null,
  createdById: 1,
  createdAt: new Date(),
  updatedAt: new Date(),
  ...overrides,
});

const mockBannerRepo = {
  findActiveBanners: jest.fn(),
  findAllBanners: jest.fn(),
  findBannerById: jest.fn(),
  createBanner: jest.fn(),
  updateBanner: jest.fn(),
  softDeleteBanner: jest.fn(),
};

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('BannerService', () => {
  let service: BannerService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        BannerService,
        { provide: BannerRepository, useValue: mockBannerRepo },
      ],
    }).compile();

    service = module.get<BannerService>(BannerService);
  });

  describe('getActiveBanners', () => {
    it('returns active banners filtered by placement', async () => {
      const banners = [buildBanner()];
      mockBannerRepo.findActiveBanners.mockResolvedValue(banners);

      const result = await service.getActiveBanners({ placement: 'HOME_HERO' });

      expect(mockBannerRepo.findActiveBanners).toHaveBeenCalledWith('HOME_HERO');
      expect(result).toEqual(banners);
    });
  });

  describe('createBanner', () => {
    it('creates a banner', async () => {
      const dto = {
        title: 'Flash Sale',
        imageUrl: 'https://cdn.example.com/flash.jpg',
        placement: 'HOME_HERO' as const,
        displayOrder: 1,
        isActive: true,
      };
      const createdBanner = buildBanner({ ...dto });
      mockBannerRepo.createBanner.mockResolvedValue(createdBanner);

      const result = await service.createBanner(dto, 1);

      expect(mockBannerRepo.createBanner).toHaveBeenCalledWith(dto, 1);
      expect(result).toEqual(createdBanner);
    });
  });

  describe('deleteBanner', () => {
    it('soft deletes a banner', async () => {
      mockBannerRepo.findBannerById.mockResolvedValue(buildBanner());
      mockBannerRepo.softDeleteBanner.mockResolvedValue(buildBanner({ deletedAt: new Date() }));

      await service.deleteBanner(1);

      expect(mockBannerRepo.softDeleteBanner).toHaveBeenCalledWith(1);
    });

    it('throws NotFound exception when banner does not exist', async () => {
      mockBannerRepo.findBannerById.mockResolvedValue(null);

      try {
        await service.deleteBanner(99);
        fail('Should throw BannerErrors.NotFound');
      } catch (e: any) {
        expect(e.response.message).toBe('Banner.NotFound');
      }
    });
  });
});
