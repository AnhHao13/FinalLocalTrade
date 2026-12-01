import { HttpStatus } from '@nestjs/common';

import { ErrorMetadata } from 'src/shared/foundation';

export const LANGUAGE_SUCCESS = {
  CREATE_SUCCESS: 'Language.CreateSuccess',
  UPDATE_SUCCESS: 'Language.UpdateSuccess',
  DELETE_SUCCESS: 'Language.DeleteSuccess',
} as const;

export type LanguageSuccessKey = keyof typeof LANGUAGE_SUCCESS;

export const LANGUAGE_ERROR_REGISTRY = {
  LANGUAGE_NOT_FOUND: {
    errorCode: 'LANGUAGE_NOT_FOUND',
    messageKey: 'Language.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'The specified language was not found.',
  },
  LANGUAGE_ALREADY_EXISTS: {
    errorCode: 'LANGUAGE_ALREADY_EXISTS',
    messageKey: 'Language.AlreadyExists',
    status: HttpStatus.CONFLICT,
    description: 'The language already exists.',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type LanguageErrorKey = keyof typeof LANGUAGE_ERROR_REGISTRY;
