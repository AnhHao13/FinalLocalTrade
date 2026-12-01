import { Injectable } from '@nestjs/common';

import { CouponType } from 'src/shared/foundation';

import { CreateCouponDto, UpdateCouponDto } from './dto/coupon.dto';
import { CouponRepository } from './coupon.repo';
import { CouponErrors } from './coupon.exception';

export type CouponValidationResult = {
  coupon: {
    id: number;
    code: string;
    type: string;
    value: number;
    maxDiscount: number | null;
  };
  discountAmount: number;
};

@Injectable()
export class CouponService {
  constructor(private readonly couponRepo: CouponRepository) {}

  // ─── Validate coupon before applying ─────────────────────────────────────

  async validate(
    code: string,
    orderAmount: number,
    userId: number,
  ): Promise<CouponValidationResult> {
    const coupon = await this.couponRepo.findActiveCouponByCode(
      code.toUpperCase(),
    );

    if (!coupon) {
      throw CouponErrors.NotFound();
    }

    const now = new Date();
    if (coupon.startAt && coupon.startAt > now) {
      throw CouponErrors.NotStarted();
    }
    if (coupon.endAt && coupon.endAt < now) {
      throw CouponErrors.Expired();
    }
    if (orderAmount < coupon.minOrderAmount) {
      throw CouponErrors.MinOrderNotMet();
    }
    if (coupon.usageLimit !== null && coupon.usageCount >= coupon.usageLimit) {
      throw CouponErrors.LimitReached();
    }

    // Check per-user limit
    const userUsageCount = await this.couponRepo.getUserUsageCount(
      coupon.id,
      userId,
    );
    if (userUsageCount >= coupon.perUserLimit) {
      throw CouponErrors.UserLimitReached();
    }

    const discountAmount = this.calculateDiscount(coupon, orderAmount);

    return {
      coupon: {
        id: coupon.id,
        code: coupon.code,
        type: coupon.type,
        value: coupon.value,
        maxDiscount: coupon.maxDiscount,
      },
      discountAmount,
    };
  }

  // ─── Apply coupon (called within order creation transaction) ─────────────

  calculateDiscount(
    coupon: { type: CouponType; value: number; maxDiscount: number | null },
    orderAmount: number,
  ): number {
    let discount = 0;
    if (coupon.type === CouponType.PERCENTAGE) {
      discount = (orderAmount * coupon.value) / 100;
      if (coupon.maxDiscount !== null) {
        discount = Math.min(discount, coupon.maxDiscount);
      }
    } else if (coupon.type === CouponType.FIXED_AMOUNT) {
      discount = Math.min(coupon.value, orderAmount);
    } else if (coupon.type === CouponType.FREE_SHIPPING) {
      discount = 0; // Shipping discount handled separately
    }
    return Math.round(discount);
  }

  // ─── Admin CRUD ───────────────────────────────────────────────────────────

  findAll() {
    return this.couponRepo.findAll();
  }

  create(dto: CreateCouponDto, userId: number) {
    dto.code = dto.code.toUpperCase();
    return this.couponRepo.createCoupon(dto, userId);
  }

  async update(couponId: number, dto: UpdateCouponDto) {
    const coupon = await this.couponRepo.findCouponById(couponId);
    if (!coupon) throw CouponErrors.NotFound();

    if (dto.code) {
      dto.code = dto.code.toUpperCase();
    }
    return this.couponRepo.updateCoupon(couponId, dto);
  }

  async delete(couponId: number) {
    const coupon = await this.couponRepo.findCouponById(couponId);
    if (!coupon) throw CouponErrors.NotFound();

    return this.couponRepo.softDeleteCoupon(couponId);
  }
}
