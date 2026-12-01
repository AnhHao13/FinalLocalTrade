import { Injectable } from '@nestjs/common';
import { MediaStatus } from 'src/shared/foundation';

import { BaseRepository } from 'src/shared/data';
import { PrismaService } from 'src/shared/platform';

import {
  CreateMediaPayloadType,
  MediaModelType,
  UpdateMediaPayloadType,
} from './media.model';
import { MEDIA_ALLOWED_FILTER_FIELDS, MEDIA_ALLOWED_SORT_FIELDS } from './dto';

@Injectable()
export class MediaRepository extends BaseRepository<
  MediaModelType,
  CreateMediaPayloadType,
  UpdateMediaPayloadType
> {
  protected readonly modelName = 'media';

  constructor(prismaService: PrismaService) {
    super(prismaService, {
      allowedFilterFields: MEDIA_ALLOWED_FILTER_FIELDS,
      allowedSortFields: MEDIA_ALLOWED_SORT_FIELDS,
    });
  }

  /** Find a media by its S3 key */
  async findByKey(key: string): Promise<MediaModelType | null> {
    return await this.prismaService.media.findFirst({
      where: { key, deletedAt: null },
    });
  }

  /** Find all stale PENDING media older than threshold */
  async findStalePending(beforeDate: Date): Promise<MediaModelType[]> {
    return await this.prismaService.media.findMany({
      where: {
        status: MediaStatus.PENDING,
        createdAt: { lt: beforeDate },
        deletedAt: null,
      },
      take: 100, // Process in batches
    });
  }

  /** Bulk update status to FAILED for stale media */
  async markAsFailed(ids: number[]): Promise<number> {
    const result = await this.prismaService.media.updateMany({
      where: { id: { in: ids } },
      data: { status: MediaStatus.FAILED, deletedAt: new Date() },
    });
    return result.count;
  }
}
