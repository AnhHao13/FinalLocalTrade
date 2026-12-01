import { createErrorFactory } from 'src/shared/foundation';

import { BLOG_ERROR_REGISTRY } from './blog.constants';

const create = createErrorFactory(BLOG_ERROR_REGISTRY);

export const BlogErrors = {
  NotFound: () => create('NOT_FOUND'),
  Forbidden: () => create('FORBIDDEN'),
  NoTranslationFound: () => create('NO_TRANSLATION_FOUND'),
  CategoryNotFound: () => create('CATEGORY_NOT_FOUND'),
  TranslationFailed: () => create('TRANSLATION_FAILED'),
  InvalidTranslationPayload: () => create('INVALID_TRANSLATION_PAYLOAD'),
} as const;
