import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/platform';
import { BannerPlacement } from 'src/shared/foundation';
import { CreateBannerDto, UpdateBannerDto } from './dto/banner.dto';

@Injectable()
export class BannerRepository {
  constructor(private readonly prisma: PrismaService) {}

  findActiveBanners(placement?: BannerPlacement) {
    const now = new Date();
    return this.prisma.banner.findMany({
      where: {
        isActive: true,
        deletedAt: null,
        ...(placement ? { placement } : {}),
        OR: [{ startAt: null }, { startAt: { lte: now } }],
        AND: [
          {
            OR: [{ endAt: null }, { endAt: { gte: now } }],
          },
        ],
      },
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  findAllBanners(placement?: BannerPlacement) {
    return this.prisma.banner.findMany({
      where: {
        deletedAt: null,
        ...(placement ? { placement } : {}),
      },
      orderBy: [{ displayOrder: 'asc' }, { createdAt: 'desc' }],
    });
  }

  findBannerById(id: number) {
    return this.prisma.banner.findFirst({
      where: { id, deletedAt: null },
    });
  }

  createBanner(dto: CreateBannerDto, createdById: number) {
    return this.prisma.banner.create({
      data: {
        ...dto,
        createdById,
        startAt: dto.startAt ? new Date(dto.startAt) : null,
        endAt: dto.endAt ? new Date(dto.endAt) : null,
      },
    });
  }

  updateBanner(id: number, dto: UpdateBannerDto) {
    return this.prisma.banner.update({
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

  softDeleteBanner(id: number) {
    return this.prisma.banner.update({
      where: { id },
      data: { deletedAt: new Date() },
    });
  }
}
