/**
 * Media upload configuration constants.
 *
 * Defines allowed MIME types, max file sizes, and folder presets
 * for each media category (products, avatars, banners, etc.).
 */

/** Allowed image MIME types */
export const IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
] as const;

/** Allowed video MIME types */
export const VIDEO_MIME_TYPES = [
  'video/mp4',
  'video/quicktime',
  'video/webm',
] as const;

/** All allowed MIME types */
export const ALL_MEDIA_MIME_TYPES = [
  ...IMAGE_MIME_TYPES,
  ...VIDEO_MIME_TYPES,
] as const;

/** Maximum file sizes in bytes per category */
export const MAX_FILE_SIZES = {
  IMAGE: 10 * 1024 * 1024, // 10 MB
  VIDEO: 100 * 1024 * 1024, // 100 MB
  AVATAR: 5 * 1024 * 1024, // 5 MB
} as const;

/** Maximum files per single upload request */
export const MAX_FILES_PER_UPLOAD = 10;

/** Stale PENDING media cleanup threshold (24 hours) */
export const STALE_MEDIA_THRESHOLD_MS = 24 * 60 * 60 * 1000;

/**
 * Folder presets — each folder defines allowed types and size limits.
 * The key is used directly as the S3 key prefix.
 */
export const MEDIA_FOLDERS = {
  products: {
    label: 'Product images',
    allowedMimeTypes: [...IMAGE_MIME_TYPES],
    maxFileSize: MAX_FILE_SIZES.IMAGE,
    isPublic: true,
  },
  avatars: {
    label: 'User avatars',
    allowedMimeTypes: ['image/jpeg', 'image/png', 'image/webp'],
    maxFileSize: MAX_FILE_SIZES.AVATAR,
    isPublic: true,
  },
  banners: {
    label: 'Banner images',
    allowedMimeTypes: [...IMAGE_MIME_TYPES],
    maxFileSize: MAX_FILE_SIZES.IMAGE,
    isPublic: true,
  },
  blogs: {
    label: 'Blog images',
    allowedMimeTypes: [...IMAGE_MIME_TYPES],
    maxFileSize: MAX_FILE_SIZES.IMAGE,
    isPublic: true,
  },
  reviews: {
    label: 'Review attachments',
    allowedMimeTypes: [...IMAGE_MIME_TYPES, ...VIDEO_MIME_TYPES],
    maxFileSize: MAX_FILE_SIZES.VIDEO,
    isPublic: true,
  },
  videos: {
    label: 'General videos',
    allowedMimeTypes: [...VIDEO_MIME_TYPES],
    maxFileSize: MAX_FILE_SIZES.VIDEO,
    isPublic: true,
  },
} as const satisfies Record<
  string,
  {
    label: string;
    allowedMimeTypes: readonly string[];
    maxFileSize: number;
    isPublic: boolean;
  }
>;

export type MediaFolder = keyof typeof MEDIA_FOLDERS;

/** List of valid folder names (for Zod validation) */
export const VALID_FOLDERS = Object.keys(MEDIA_FOLDERS) as MediaFolder[];
