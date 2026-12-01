import { HttpStatus } from '@nestjs/common';

import { ErrorMetadata } from 'src/shared/foundation';

export const MEDIA_SUCCESS = {
  UPLOAD_SUCCESS: 'Media.UploadSuccess',
  DELETE_SUCCESS: 'Media.DeleteSuccess',
  PRESIGN_SUCCESS: 'Media.PresignSuccess',
  CONFIRM_SUCCESS: 'Media.ConfirmSuccess',
} as const;

export type MediaSuccessKey = keyof typeof MEDIA_SUCCESS;

export const MEDIA_ERROR_REGISTRY = {
  NotFoundMedia: {
    errorCode: 'MEDIA_NOT_FOUND',
    messageKey: 'Media.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'The specified media was not found.',
  },
  InvalidFileType: {
    errorCode: 'MEDIA_INVALID_FILE_TYPE',
    messageKey: 'Media.InvalidFileType',
    status: HttpStatus.BAD_REQUEST,
    description: 'The file type is not allowed for this folder.',
  },
  FileTooLarge: {
    errorCode: 'MEDIA_FILE_TOO_LARGE',
    messageKey: 'Media.FileTooLarge',
    status: HttpStatus.BAD_REQUEST,
    description: 'The file exceeds the maximum allowed size.',
  },
  TooManyFiles: {
    errorCode: 'MEDIA_TOO_MANY_FILES',
    messageKey: 'Media.TooManyFiles',
    status: HttpStatus.BAD_REQUEST,
    description: 'Too many files in a single upload request.',
  },
  UploadFailed: {
    errorCode: 'MEDIA_UPLOAD_FAILED',
    messageKey: 'Media.UploadFailed',
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Failed to upload the file to storage.',
  },
  InvalidFolder: {
    errorCode: 'MEDIA_INVALID_FOLDER',
    messageKey: 'Media.InvalidFolder',
    status: HttpStatus.BAD_REQUEST,
    description: 'The specified folder is not valid.',
  },
  PresignFailed: {
    errorCode: 'MEDIA_PRESIGN_FAILED',
    messageKey: 'Media.PresignFailed',
    status: HttpStatus.INTERNAL_SERVER_ERROR,
    description: 'Failed to generate presigned URL.',
  },
  ConfirmFailed: {
    errorCode: 'MEDIA_CONFIRM_FAILED',
    messageKey: 'Media.ConfirmFailed',
    status: HttpStatus.BAD_REQUEST,
    description:
      'Failed to confirm media upload — object not found in storage.',
  },
  Forbidden: {
    errorCode: 'MEDIA_FORBIDDEN',
    messageKey: 'Media.Forbidden',
    status: HttpStatus.FORBIDDEN,
    description: 'You do not have permission to access this media.',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type MediaErrorKey = keyof typeof MEDIA_ERROR_REGISTRY;
