import { Injectable } from '@nestjs/common';

import { PrismaService } from 'src/shared/platform';

@Injectable()
export class AiRepository {
  constructor(private readonly prismaService: PrismaService) {}

  findRecentOrders(userId: number, take: number) {
    return this.prismaService.order.findMany({
      where: { userId, deletedAt: null },
      take,
      orderBy: { createdAt: 'desc' },
      include: {
        products: {
          include: {
            categories: {
              where: { deletedAt: null },
              select: { id: true, name: true },
            },
            brand: { select: { id: true, name: true } },
          },
        },
      },
    });
  }

  findSeedProduct(productId: number) {
    return this.prismaService.product.findFirst({
      where: { id: productId, deletedAt: null, publishedAt: { not: null } },
      include: {
        categories: {
          where: { deletedAt: null },
          select: { id: true, name: true },
        },
        brand: { select: { id: true, name: true } },
      },
    });
  }

  findRecommendationCandidates(excludedIds: number[], take: number) {
    return this.prismaService.product.findMany({
      where: {
        deletedAt: null,
        publishedAt: { not: null },
        ...(excludedIds.length > 0 ? { id: { notIn: excludedIds } } : {}),
      },
      take,
      orderBy: { publishedAt: 'desc' },
      include: {
        brand: { select: { id: true, name: true } },
        categories: {
          where: { deletedAt: null },
          select: { id: true, name: true },
        },
      },
    });
  }
}
