import { createErrorFactory } from 'src/shared/foundation';

import { MEDIA_ERROR_REGISTRY } from './media.constants';

const create = createErrorFactory(MEDIA_ERROR_REGISTRY);

export const MediaErrors = {
  NotFoundMedia: () => create('NotFoundMedia', { field: 'id' }),
  InvalidFileType: () => create('InvalidFileType', { field: 'contentType' }),
  FileTooLarge: () => create('FileTooLarge', { field: 'size' }),
  TooManyFiles: () => create('TooManyFiles', { field: 'files' }),
  UploadFailed: () => create('UploadFailed'),
  InvalidFolder: () => create('InvalidFolder', { field: 'folder' }),
  PresignFailed: () => create('PresignFailed'),
  ConfirmFailed: () => create('ConfirmFailed', { field: 'key' }),
  Forbidden: () => create('Forbidden'),
} as const;
