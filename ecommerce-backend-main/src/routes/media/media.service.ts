import { Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Cron, CronExpression } from '@nestjs/schedule';
import * as path from 'path';

import { MediaStatus, MediaType } from 'src/shared/foundation';

import {
  CACHE_KEYS,
  CACHE_TTL,
  MEDIA_FOLDERS,
  STALE_MEDIA_THRESHOLD_MS,
} from 'src/shared/foundation';
import type { MediaFolder } from 'src/shared/foundation';
import { isNotFoundPrismaError } from 'src/shared/foundation';
import { CacheService, S3StorageService } from 'src/shared/platform';
import { Filter, PaginationWithSortType } from 'src/shared/http';

import { MediaRepository } from './media.repo';
import { MediaErrors } from './media.exception';
import { PresignUploadRequestType, BatchPresignUploadRequestType } from './dto';

@Injectable()
export class MediaService {
  private readonly logger = new Logger(MediaService.name);

  constructor(
    private readonly mediaRepository: MediaRepository,
    private readonly s3StorageService: S3StorageService,
    private readonly cacheService: CacheService,
  ) {}

  // ─── Presigned URL Flow ──────────────────────────────────────────

  /**
   * Generate a presigned URL for a single file upload.
   *
   * Flow:
   * 1. Validate folder + contentType + size against folder config
   * 2. Generate unique S3 key
   * 3. Create PENDING media record in DB
   * 4. Generate presigned PUT URL
   * 5. Return URL + key for client to upload directly to S3
   */
  async generatePresignedUrl({
    data,
    userId,
  }: {
    data: PresignUploadRequestType;
    userId: number;
  }) {
    // 1. Validate folder config
    this.validateFolderConfig(
      data.folder as MediaFolder,
      data.contentType,
      data.size,
    );

    // 2. Generate unique key
    const key = this.generateKey(data.folder, data.filename);
    const mediaType = this.resolveMediaType(data.contentType);

    // 3. Create PENDING record
    const media = await this.mediaRepository.create({
      data: {
        url: this.s3StorageService.resolveUrl(key),
        key,
        type: mediaType,
        status: MediaStatus.PENDING,
        filename: data.filename,
        mimeType: data.contentType,
        size: data.size,
        folder: data.folder,
        isPublic: MEDIA_FOLDERS[data.folder as MediaFolder].isPublic,
      },
      createdById: userId,
    });

    // 4. Generate presigned URL
    try {
      const presigned = await this.s3StorageService.getUploadPresignedUrl({
        key,
        contentType: data.contentType,
      });

      return {
        presignedUrl: presigned.url,
        key: media.key,
        expiresAt: presigned.expiresAt,
      };
    } catch (error) {
      // Clean up the orphaned PENDING record
      await this.mediaRepository
        .delete({ id: media.id, deletedById: userId })
        .catch(() => {});
      this.logger.error('Failed to generate presigned URL', error);
      throw MediaErrors.PresignFailed();
    }
  }

  /**
   * Generate presigned URLs for multiple files at once.
   * Uses allSettled — partial failures don't abort the entire batch.
   */
  async generateBatchPresignedUrls({
    data,
    userId,
  }: {
    data: BatchPresignUploadRequestType;
    userId: number;
  }) {
    const settled = await Promise.allSettled(
      data.files.map(async (file) => {
        const result = await this.generatePresignedUrl({
          data: file,
          userId,
        });
        return {
          ...result,
          filename: file.filename,
        };
      }),
    );

    const results = settled
      .filter(
        (
          r,
        ): r is PromiseFulfilledResult<{
          presignedUrl: string;
          key: string;
          expiresAt: Date;
          filename: string;
        }> => r.status === 'fulfilled',
      )
      .map((r) => r.value);

    if (results.length === 0) {
      throw MediaErrors.PresignFailed();
    }

    return { results };
  }

  /**
   * Confirm that a file has been successfully uploaded to S3.
   *
   * Called by client after successful PUT to presigned URL.
   * Validates the object exists in S3, reads metadata, and updates the DB record.
   */
  async confirmUpload({ key, userId }: { key: string; userId: number }) {
    // Find the media record
    const media = await this.mediaRepository.findByKey(key);
    if (!media) throw MediaErrors.NotFoundMedia();
    if (media.createdById !== userId) throw MediaErrors.Forbidden();

    // Prevent re-confirmation — only PENDING media can be confirmed
    if (media.status !== MediaStatus.PENDING) {
      // Already confirmed or failed — return current state idempotently
      return media;
    }

    // Verify the object actually exists in S3
    const head = await this.s3StorageService.head(key);
    if (!head) throw MediaErrors.ConfirmFailed();

    // Update to UPLOADED with actual metadata from S3
    const updated = await this.mediaRepository.update({
      id: media.id,
      data: {
        status: MediaStatus.UPLOADED,
        size: head.contentLength ?? media.size,
      },
      updatedById: userId,
    });

    // Invalidate cache
    void this.cacheService.invalidateByPrefix(CACHE_KEYS.media.PREFIX);

    return updated;
  }

  // ─── Direct Upload (server-side buffer) ──────────────────────────

  /**
   * Upload a file directly via the server (buffer).
   * Used for server-side operations (e.g., image processing results).
   */
  async uploadDirect({
    buffer,
    filename,
    mimeType,
    folder,
    userId,
  }: {
    buffer: Buffer;
    filename: string;
    mimeType: string;
    folder: MediaFolder;
    userId: number;
  }) {
    this.validateFolderConfig(folder, mimeType, buffer.length);

    const key = this.generateKey(folder, filename);
    const mediaType = this.resolveMediaType(mimeType);
    const folderConfig = MEDIA_FOLDERS[folder];

    // Upload to S3
    const uploadResult = await this.s3StorageService.upload({
      buffer,
      filename: key,
      mimeType,
      isPublic: folderConfig.isPublic,
    });

    // Create DB record as UPLOADED
    const media = await this.mediaRepository.create({
      data: {
        url: uploadResult.url,
        key: uploadResult.key,
        type: mediaType,
        status: MediaStatus.UPLOADED,
        filename,
        mimeType: uploadResult.mimeType,
        size: uploadResult.size,
        folder,
        isPublic: folderConfig.isPublic,
      },
      createdById: userId,
    });

    void this.cacheService.invalidateByPrefix(CACHE_KEYS.media.PREFIX);

    return media;
  }

  // ─── Read Operations ─────────────────────────────────────────────

  async getMedias({
    query,
    filters = [],
  }: {
    query: PaginationWithSortType;
    filters?: Filter[];
  }) {
    return this.mediaRepository.list(query, filters);
  }

  async getMediaById(id: number) {
    const media = await this.cacheService.getOrSet(
      CACHE_KEYS.media.byId(id),
      () => this.mediaRepository.findById(id),
      CACHE_TTL.MEDIUM,
    );

    if (!media) throw MediaErrors.NotFoundMedia();

    return media;
  }

  // ─── Delete ──────────────────────────────────────────────────────

  /**
   * Soft-delete a media record and delete the S3 object.
   * S3 deletion is best-effort — DB record is deleted regardless.
   */
  async deleteMedia({ id, userId }: { id: number; userId: number }) {
    const media = await this.mediaRepository.findById(id);
    if (!media) throw MediaErrors.NotFoundMedia();
    if (media.createdById !== userId) throw MediaErrors.Forbidden();

    // Soft-delete in DB first (authoritative)
    try {
      await this.mediaRepository.delete({ id, deletedById: userId });
    } catch (error) {
      if (isNotFoundPrismaError(error)) throw MediaErrors.NotFoundMedia();
      throw error;
    }

    // Delete from S3 (best-effort — cleanup cron handles failures)
    void this.s3StorageService.delete(media.key);

    void this.cacheService.invalidateByPrefix(CACHE_KEYS.media.PREFIX);
  }

  // ─── Cleanup Cron ────────────────────────────────────────────────

  /**
   * Clean up stale PENDING media records.
   * Runs every hour — marks records older than 24h as FAILED and soft-deletes.
   */
  @Cron(CronExpression.EVERY_HOUR)
  async cleanupStalePendingMedia() {
    const threshold = new Date(Date.now() - STALE_MEDIA_THRESHOLD_MS);

    const staleMedia = await this.mediaRepository.findStalePending(threshold);
    if (staleMedia.length === 0) return;

    this.logger.log(
      `Cleaning up ${staleMedia.length} stale PENDING media records`,
    );

    // Mark as FAILED in DB first (authoritative)
    const ids = staleMedia.map((m) => m.id);
    const count = await this.mediaRepository.markAsFailed(ids);

    // Delete from S3 (best-effort — these may never have been uploaded)
    const keys = staleMedia.map((m) => m.key);
    void this.s3StorageService.deleteMany(keys);

    this.logger.log(`Cleaned up ${count} stale PENDING media records`);
  }

  // ─── Helpers ─────────────────────────────────────────────────────

  /** Generate a unique S3 key: folder/YYYY-MM/uuid.ext */
  private generateKey(folder: string, filename: string): string {
    const ext = path.extname(filename).toLowerCase() || '.bin';
    const now = new Date();
    const datePrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
    return `${folder}/${datePrefix}/${randomUUID()}${ext}`;
  }

  /** Resolve MediaType enum from MIME type */
  private resolveMediaType(mimeType: string): MediaType {
    return mimeType.startsWith('video/') ? MediaType.VIDEO : MediaType.IMAGE;
  }

  /** Validate file against folder configuration */
  private validateFolderConfig(
    folder: MediaFolder,
    contentType: string,
    size: number,
  ): void {
    const config = MEDIA_FOLDERS[folder];
    if (!config) throw MediaErrors.InvalidFolder();

    if (!(config.allowedMimeTypes as readonly string[]).includes(contentType)) {
      throw MediaErrors.InvalidFileType();
    }

    if (size > config.maxFileSize) {
      throw MediaErrors.FileTooLarge();
    }
  }
}
