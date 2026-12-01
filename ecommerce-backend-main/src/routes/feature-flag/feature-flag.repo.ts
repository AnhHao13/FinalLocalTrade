import { Injectable } from '@nestjs/common';
import { PrismaService } from 'src/shared/platform';

@Injectable()
export class FeatureFlagRepository {
  constructor(private readonly prisma: PrismaService) {}

  getAll() {
    return this.prisma.featureFlag.findMany();
  }

  findByKey(key: string) {
    return this.prisma.featureFlag.findUnique({ where: { key } });
  }

  upsert(key: string, isEnabled: boolean) {
    return this.prisma.featureFlag.upsert({
      where: { key },
      create: { key, isEnabled },
      update: { isEnabled },
    });
  }

  seedUpsert(key: string, isEnabled: boolean, description: string) {
    return this.prisma.featureFlag.upsert({
      where: { key },
      create: { key, isEnabled, description },
      update: {}, // Don't overwrite existing during seed
    });
  }
}
