import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/platform';
import { CouponStatus, CouponType } from 'src/shared/foundation';
import { CreateCouponDto, UpdateCouponDto } from './dto/coupon.dto';

@Injectable()
export class CouponRepository {
  constructor(private readonly prisma: PrismaService) {}

  findActiveCouponByCode(code: string) {
    return this.prisma.coupon.findFirst({
      where: { code, deletedAt: null, status: CouponStatus.ACTIVE },
    });
  }

  findAll() {
    return this.prisma.coupon.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
  }

  findCouponById(id: number) {
    return this.prisma.coupon.findFirst({
      where: { id, deletedAt: null },
    });
  }

  getUserUsageCount(couponId: number, userId: number) {
    return this.prisma.couponUsage.count({
      where: { couponId, userId },
    });
  }

  createCoupon(dto: CreateCouponDto, createdById: number) {
    return this.prisma.coupon.create({
      data: {
        code: dto.code,
        type: dto.type as CouponType,
        value: dto.value,
        minOrderAmount: dto.minOrderAmount ?? 0,
        maxDiscount: dto.maxDiscount ?? null,
        usageLimit: dto.usageLimit ?? null,
        perUserLimit: dto.perUserLimit ?? 1,
        description: dto.description ?? null,
        startAt: dto.startAt ? new Date(dto.startAt) : null,
        endAt: dto.endAt ? new Date(dto.endAt) : null,
        createdById,
      },
    });
  }

  updateCoupon(id: number, dto: UpdateCouponDto) {
    return this.prisma.coupon.update({
      where: { id },
      data: {
        ...dto,
        startAt:
          dto.startAt !== undefined
            ? dto.startAt
              ? new Date(dto.startAt)
              : null
            : undefined,
        endAt:
          dto.endAt !== undefined
            ? dto.endAt
              ? new Date(dto.endAt)
              : null
            : undefined,
      },
    });
  }

  softDeleteCoupon(id: number) {
    return this.prisma.coupon.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
