import { createErrorFactory } from 'src/shared/foundation';

import { LANGUAGE_ERROR_REGISTRY } from './language.constants';

const create = createErrorFactory(LANGUAGE_ERROR_REGISTRY);

export const LanguageErrors = {
  LanguageNotFound: () => create('LANGUAGE_NOT_FOUND', { field: 'id' }),
  LanguageAlreadyExists: () =>
    create('LANGUAGE_ALREADY_EXISTS', { field: 'id' }),
} as const;
