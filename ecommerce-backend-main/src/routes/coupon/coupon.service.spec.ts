import { Test, TestingModule } from '@nestjs/testing';

import { CouponService } from './coupon.service';
import { CouponStatus, CouponType } from 'src/shared/foundation';
import { CouponRepository } from './coupon.repo';
import { CouponErrors } from './coupon.exception';

// ─── Mock Factory ─────────────────────────────────────────────────────────────

const buildCoupon = (overrides: Partial<ReturnType<typeof buildCoupon>> = {}) => ({
  id: 1,
  code: 'TEST10',
  type: CouponType.PERCENTAGE,
  value: 10,
  minOrderAmount: 100000,
  maxDiscount: 50000,
  usageLimit: 100,
  usageCount: 0,
  perUserLimit: 1,
  status: CouponStatus.ACTIVE,
  startAt: null,
  endAt: null,
  createdById: 1,
  ...overrides,
});

const mockCouponRepo = {
  findActiveCouponByCode: jest.fn(),
  getUserUsageCount: jest.fn(),
  findAll: jest.fn(),
  findCouponById: jest.fn(),
  createCoupon: jest.fn(),
  updateCoupon: jest.fn(),
  softDeleteCoupon: jest.fn(),
};

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('CouponService', () => {
  let service: CouponService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        CouponService,
        { provide: CouponRepository, useValue: mockCouponRepo },
      ],
    }).compile();

    service = module.get<CouponService>(CouponService);
  });

  // ─── validate ───────────────────────────────────────────────────────────────

  describe('validate', () => {
    it('throws NotFound when coupon does not exist', async () => {
      mockCouponRepo.findActiveCouponByCode.mockResolvedValue(null);

      await expect(service.validate('INVALID', 500000, 5)).rejects.toThrow(
        CouponErrors.NotFound(),
      );
    });

    it('throws MinOrderNotMet when order amount is too low', async () => {
      mockCouponRepo.findActiveCouponByCode.mockResolvedValue(buildCoupon({ minOrderAmount: 500000 }));
      mockCouponRepo.getUserUsageCount.mockResolvedValue(0);

      await expect(service.validate('TEST10', 100000, 5)).rejects.toThrow(
        CouponErrors.MinOrderNotMet(),
      );
    });

    it('throws UserLimitReached when user exceeded per-user limit', async () => {
      mockCouponRepo.findActiveCouponByCode.mockResolvedValue(buildCoupon({ perUserLimit: 1 }));
      mockCouponRepo.getUserUsageCount.mockResolvedValue(1);

      await expect(service.validate('TEST10', 500000, 5)).rejects.toThrow(
        CouponErrors.UserLimitReached(),
      );
    });

    it('throws LimitReached when global usage limit is reached', async () => {
      mockCouponRepo.findActiveCouponByCode.mockResolvedValue(
        buildCoupon({ usageLimit: 10, usageCount: 10 }),
      );
      mockCouponRepo.getUserUsageCount.mockResolvedValue(0);

      await expect(service.validate('TEST10', 500000, 5)).rejects.toThrow(
        CouponErrors.LimitReached(),
      );
    });

    it('calculates PERCENTAGE discount correctly', async () => {
      mockCouponRepo.findActiveCouponByCode.mockResolvedValue(
        buildCoupon({ type: CouponType.PERCENTAGE, value: 10, maxDiscount: 50000 }),
      );
      mockCouponRepo.getUserUsageCount.mockResolvedValue(0);

      const result = await service.validate('TEST10', 500000, 5);

      expect(result.discountAmount).toBe(50000); // 10% of 500000 = 50000, capped at maxDiscount
    });

    it('calculates PERCENTAGE discount without cap', async () => {
      mockCouponRepo.findActiveCouponByCode.mockResolvedValue(
        buildCoupon({ type: CouponType.PERCENTAGE, value: 10, maxDiscount: null }),
      );
      mockCouponRepo.getUserUsageCount.mockResolvedValue(0);

      const result = await service.validate('TEST10', 200000, 5);

      expect(result.discountAmount).toBe(20000); // 10% of 200000
    });

    it('calculates FIXED_AMOUNT discount correctly', async () => {
      mockCouponRepo.findActiveCouponByCode.mockResolvedValue(
        buildCoupon({ type: CouponType.FIXED_AMOUNT, value: 50000 }),
      );
      mockCouponRepo.getUserUsageCount.mockResolvedValue(0);

      const result = await service.validate('TEST10', 300000, 5);

      expect(result.discountAmount).toBe(50000);
    });

    it('caps FIXED_AMOUNT at order total (no negative result)', async () => {
      mockCouponRepo.findActiveCouponByCode.mockResolvedValue(
        buildCoupon({ type: CouponType.FIXED_AMOUNT, value: 200000, minOrderAmount: 0 }),
      );
      mockCouponRepo.getUserUsageCount.mockResolvedValue(0);

      const result = await service.validate('TEST10', 100000, 5);

      expect(result.discountAmount).toBe(100000); // Capped at order amount
    });

    it('returns FREE_SHIPPING discount', async () => {
      mockCouponRepo.findActiveCouponByCode.mockResolvedValue(
        buildCoupon({ type: CouponType.FREE_SHIPPING, value: 0 }),
      );
      mockCouponRepo.getUserUsageCount.mockResolvedValue(0);

      const result = await service.validate('FREESHIP', 300000, 5);

      expect(result.coupon.type).toBe(CouponType.FREE_SHIPPING); // Shipping discount handled at checkout
    });
  });
});
