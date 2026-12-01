// src/shared/foundation/types/file-storage.type.ts

/** File storage provider identifiers */
export type StorageProvider =
  | 'local'
  | 's3'
  | 'gcs'
  | 'azure'
  | 'cloudinary'
  | (string & {});

/** File upload request */
export interface FileUploadRequest {
  /** File content as Buffer */
  buffer: Buffer;
  /** Original filename */
  filename: string;
  /** MIME type (e.g., 'image/jpeg', 'application/pdf') */
  mimeType: string;
  /** Target directory / key prefix */
  directory?: string;
  /** Whether the file should be publicly accessible */
  isPublic?: boolean;
  /** Maximum allowed file size in bytes (for validation) */
  maxSize?: number;
  /** Allowed MIME types (for validation) */
  allowedMimeTypes?: string[];
}

/** Successful upload result */
export interface FileUploadResult {
  /** Public / accessible URL */
  url: string;
  /** Storage key / path for future operations */
  key: string;
  /** Actual file size in bytes */
  size: number;
  /** Detected MIME type */
  mimeType: string;
  /** Storage provider used */
  provider: StorageProvider;
}

/** Request to generate a pre-signed URL */
export interface SignedUrlRequest {
  /** Storage key of the object */
  key: string;
  /** URL validity duration in seconds */
  expiresIn: number;
  /** Content-Type for upload-type signed URLs */
  contentType?: string;
}

/** Pre-signed URL result */
export interface SignedUrlResult {
  /** Pre-signed URL */
  url: string;
  /** Expiration timestamp */
  expiresAt: Date;
}
