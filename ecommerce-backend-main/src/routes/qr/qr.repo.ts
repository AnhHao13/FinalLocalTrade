import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/platform';
import { QRCodeType } from 'src/shared/foundation';

@Injectable()
export class QRRepository {
  constructor(private readonly prisma: PrismaService) {}

  findActiveQR(type: QRCodeType, referenceId: string, now: Date) {
    return this.prisma.qRCode.findFirst({
      where: {
        type,
        referenceId,
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gte: now } }],
      },
    });
  }

  createQR(
    type: QRCodeType,
    referenceId: string,
    code: string,
    expiresAt: Date | null,
    createdById: number,
  ) {
    return this.prisma.qRCode.create({
      data: {
        type,
        referenceId,
        code,
        isActive: true,
        expiresAt,
        createdById,
      },
    });
  }

  resolveQR(code: string, now: Date) {
    return this.prisma.qRCode.findFirst({
      where: {
        code,
        isActive: true,
        OR: [{ expiresAt: null }, { expiresAt: { gte: now } }],
      },
    });
  }

  resolveSKU(id: number) {
    return this.prisma.sKU.findUnique({
      where: { id },
      include: { product: { include: { productTranslations: true } } },
    });
  }

  resolveUser(id: number) {
    return this.prisma.user.findUnique({
      where: { id },
      select: { id: true, name: true, email: true, avatar: true, status: true },
    });
  }

  resolveShop(id: number) {
    return this.prisma.shop.findUnique({
      where: { id },
    });
  }

  resolveAttendanceShop(id: number) {
    return this.prisma.shop.findUnique({
      where: { id },
      select: { id: true, name: true, userId: true },
    });
  }

  deactivateQR(code: string) {
    return this.prisma.qRCode.updateMany({
      where: { code },
      data: { isActive: false },
    });
  }
}
