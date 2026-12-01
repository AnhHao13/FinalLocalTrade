import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import {
  S3Client,
  PutObjectCommand,
  DeleteObjectCommand,
  DeleteObjectsCommand,
  HeadObjectCommand,
  GetObjectCommand,
  CreateMultipartUploadCommand,
  UploadPartCommand,
  CompleteMultipartUploadCommand,
  AbortMultipartUploadCommand,
} from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { envConfig } from '../config';
import {
  FileUploadRequest,
  FileUploadResult,
  SignedUrlRequest,
  SignedUrlResult,
} from '../../foundation/types/file-storage.type';

/** Default presigned URL expiration (15 minutes) */
const DEFAULT_PRESIGN_EXPIRES = 900;

/** Maximum presigned URL expiration (1 hour) */
const MAX_PRESIGN_EXPIRES = 3600;

/** S3 DeleteObjects batch limit */
const DELETE_BATCH_SIZE = 1000;

/**
 * S3-based file storage service.
 *
 * Supports:
 * - Direct upload (buffer → S3)
 * - Presigned URL generation (client → S3 direct)
 * - Multipart upload initiation (large files)
 * - CloudFront CDN URL resolution
 * - S3-compatible providers (AWS, MinIO, VN Data Storage)
 */
@Injectable()
export class S3StorageService implements OnModuleInit {
  private readonly logger = new Logger(S3StorageService.name);
  private client: S3Client | null = null;
  private readonly bucket: string;
  private readonly region: string;
  private readonly cloudfrontDomain?: string;
  private readonly endpoint?: string;

  constructor() {
    this.bucket = envConfig.S3_BUCKET ?? '';
    this.region = envConfig.S3_REGION;
    this.cloudfrontDomain = envConfig.CLOUDFRONT_DOMAIN;
    this.endpoint = envConfig.S3_ENDPOINT;
  }

  onModuleInit() {
    if (
      !envConfig.S3_BUCKET ||
      !envConfig.S3_ACCESS_KEY ||
      !envConfig.S3_SECRET_KEY
    ) {
      this.logger.warn(
        'S3 credentials not configured — file storage operations will fail. Set S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY.',
      );
      return;
    }

    this.client = new S3Client({
      region: this.region,
      endpoint: this.endpoint,
      forcePathStyle: !!this.endpoint, // Required for S3-compatible providers
      credentials: {
        accessKeyId: envConfig.S3_ACCESS_KEY,
        secretAccessKey: envConfig.S3_SECRET_KEY,
      },
    });
    this.logger.log(
      `S3 client initialized — bucket: ${this.bucket}, region: ${this.region}${this.endpoint ? `, endpoint: ${this.endpoint}` : ''}`,
    );
  }

  /** Ensure the client is configured before any operation */
  private ensureConfigured(): S3Client {
    if (!this.client) {
      throw new Error(
        'S3 client is not configured. Set S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY environment variables.',
      );
    }
    return this.client;
  }

  // ─── Upload (buffer → S3) ────────────────────────────────────────

  async upload(request: FileUploadRequest): Promise<FileUploadResult> {
    const s3 = this.ensureConfigured();
    const key = request.directory
      ? `${request.directory}/${request.filename}`
      : request.filename;

    await s3.send(
      new PutObjectCommand({
        Bucket: this.bucket,
        Key: key,
        Body: request.buffer,
        ContentType: request.mimeType,
        CacheControl: 'public, max-age=31536000, immutable',
        ...(request.isPublic !== false && { ACL: 'public-read' }),
      }),
    );

    return {
      url: this.resolveUrl(key),
      key,
      size: request.buffer.length,
      mimeType: request.mimeType,
      provider: 's3',
    };
  }

  // ─── Delete ──────────────────────────────────────────────────────

  async delete(key: string): Promise<boolean> {
    const s3 = this.ensureConfigured();
    try {
      await s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key }));
      return true;
    } catch (error) {
      this.logger.warn(`Failed to delete S3 object: ${key}`, error);
      return false;
    }
  }

  // ─── Delete Multiple (batch API) ─────────────────────────────────

  async deleteMany(keys: string[]): Promise<number> {
    if (keys.length === 0) return 0;
    const s3 = this.ensureConfigured();
    let deleted = 0;

    // S3 DeleteObjects supports max 1000 keys per request
    for (let i = 0; i < keys.length; i += DELETE_BATCH_SIZE) {
      const batch = keys.slice(i, i + DELETE_BATCH_SIZE);
      try {
        const result = await s3.send(
          new DeleteObjectsCommand({
            Bucket: this.bucket,
            Delete: {
              Objects: batch.map((key) => ({ Key: key })),
              Quiet: true,
            },
          }),
        );
        deleted += batch.length - (result.Errors?.length ?? 0);
      } catch (error) {
        this.logger.warn(
          `Failed to batch-delete ${batch.length} S3 objects`,
          error,
        );
      }
    }
    return deleted;
  }

  // ─── Presigned URL (upload) ──────────────────────────────────────

  async getUploadPresignedUrl(params: {
    key: string;
    contentType: string;
    expiresIn?: number;
    maxSize?: number;
  }): Promise<SignedUrlResult> {
    const expiresIn = Math.min(
      params.expiresIn ?? DEFAULT_PRESIGN_EXPIRES,
      MAX_PRESIGN_EXPIRES,
    );

    const command = new PutObjectCommand({
      Bucket: this.bucket,
      Key: params.key,
      ContentType: params.contentType,
      CacheControl: 'public, max-age=31536000, immutable',
    });

    const url = await getSignedUrl(this.ensureConfigured(), command, {
      expiresIn,
    });

    return {
      url,
      expiresAt: new Date(Date.now() + expiresIn * 1000),
    };
  }

  // ─── Presigned URL (download) ────────────────────────────────────

  async getSignedUrl(request: SignedUrlRequest): Promise<SignedUrlResult> {
    const expiresIn = Math.min(
      request.expiresIn ?? DEFAULT_PRESIGN_EXPIRES,
      MAX_PRESIGN_EXPIRES,
    );

    const command = new GetObjectCommand({
      Bucket: this.bucket,
      Key: request.key,
    });

    const url = await getSignedUrl(this.ensureConfigured(), command, {
      expiresIn,
    });

    return {
      url,
      expiresAt: new Date(Date.now() + expiresIn * 1000),
    };
  }

  // ─── Exists ──────────────────────────────────────────────────────

  async exists(key: string): Promise<boolean> {
    const s3 = this.ensureConfigured();
    try {
      await s3.send(new HeadObjectCommand({ Bucket: this.bucket, Key: key }));
      return true;
    } catch {
      return false;
    }
  }

  // ─── Head (get metadata) ─────────────────────────────────────────

  async head(
    key: string,
  ): Promise<{ contentType?: string; contentLength?: number } | null> {
    const s3 = this.ensureConfigured();
    try {
      const res = await s3.send(
        new HeadObjectCommand({ Bucket: this.bucket, Key: key }),
      );
      return {
        contentType: res.ContentType,
        contentLength: res.ContentLength,
      };
    } catch {
      return null;
    }
  }

  // ─── Multipart upload helpers ────────────────────────────────────

  async initiateMultipartUpload(params: {
    key: string;
    contentType: string;
  }): Promise<string> {
    const s3 = this.ensureConfigured();
    const result = await s3.send(
      new CreateMultipartUploadCommand({
        Bucket: this.bucket,
        Key: params.key,
        ContentType: params.contentType,
        CacheControl: 'public, max-age=31536000, immutable',
      }),
    );

    if (!result.UploadId) {
      throw new Error('Failed to initiate multipart upload');
    }
    return result.UploadId;
  }

  async getPartPresignedUrl(params: {
    key: string;
    uploadId: string;
    partNumber: number;
    expiresIn?: number;
  }): Promise<string> {
    const command = new UploadPartCommand({
      Bucket: this.bucket,
      Key: params.key,
      UploadId: params.uploadId,
      PartNumber: params.partNumber,
    });

    return getSignedUrl(this.ensureConfigured(), command, {
      expiresIn: params.expiresIn ?? DEFAULT_PRESIGN_EXPIRES,
    });
  }

  async completeMultipartUpload(params: {
    key: string;
    uploadId: string;
    parts: Array<{ ETag: string; PartNumber: number }>;
  }): Promise<void> {
    await this.ensureConfigured().send(
      new CompleteMultipartUploadCommand({
        Bucket: this.bucket,
        Key: params.key,
        UploadId: params.uploadId,
        MultipartUpload: { Parts: params.parts },
      }),
    );
  }

  async abortMultipartUpload(params: {
    key: string;
    uploadId: string;
  }): Promise<void> {
    try {
      await this.ensureConfigured().send(
        new AbortMultipartUploadCommand({
          Bucket: this.bucket,
          Key: params.key,
          UploadId: params.uploadId,
        }),
      );
    } catch (error) {
      this.logger.warn(
        `Failed to abort multipart upload: ${params.key}`,
        error,
      );
    }
  }

  // ─── URL resolution ──────────────────────────────────────────────

  /** Resolve a key to a public URL (CloudFront if available, else S3 direct) */
  resolveUrl(key: string): string {
    if (this.cloudfrontDomain) {
      return `https://${this.cloudfrontDomain}/${key}`;
    }
    if (this.endpoint) {
      return `${this.endpoint}/${this.bucket}/${key}`;
    }
    return `https://${this.bucket}.s3.${this.region}.amazonaws.com/${key}`;
  }

  /** Whether S3 is configured and ready for operations */
  get isConfigured(): boolean {
    return this.client !== null;
  }
}
