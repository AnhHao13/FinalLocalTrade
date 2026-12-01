import { HttpStatus } from '@nestjs/common';

import { ErrorMetadata } from 'src/shared/foundation';

export const BLOG_SUCCESS = {
  CREATED: 'Blog.Created',
  UPDATED: 'Blog.Updated',
  PUBLISHED: 'Blog.Published',
  DELETED: 'Blog.Deleted',
  TRANSLATED: 'Blog.Translated',
} as const;

export type BlogSuccessKey = keyof typeof BLOG_SUCCESS;

export const BLOG_ERROR_REGISTRY = {
  NOT_FOUND: {
    errorCode: 'BLOG_NOT_FOUND',
    messageKey: 'Blog.NotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Blog post not found',
  },
  FORBIDDEN: {
    errorCode: 'BLOG_FORBIDDEN',
    messageKey: 'Blog.Forbidden',
    status: HttpStatus.FORBIDDEN,
    description: 'You do not have permission to manage this blog',
  },
  NO_TRANSLATION_FOUND: {
    errorCode: 'BLOG_NO_TRANSLATION_FOUND',
    messageKey: 'Blog.NoTranslationFound',
    status: HttpStatus.NOT_FOUND,
    description:
      'Primary translation for the blog post not found to translate from',
  },
  CATEGORY_NOT_FOUND: {
    errorCode: 'BLOG_CATEGORY_NOT_FOUND',
    messageKey: 'Blog.CategoryNotFound',
    status: HttpStatus.NOT_FOUND,
    description: 'Blog category not found',
  },
  TRANSLATION_FAILED: {
    errorCode: 'BLOG_TRANSLATION_FAILED',
    messageKey: 'Blog.TranslationFailed',
    status: HttpStatus.BAD_GATEWAY,
    description: 'AI translation service returned an error',
  },
  INVALID_TRANSLATION_PAYLOAD: {
    errorCode: 'BLOG_INVALID_TRANSLATION_PAYLOAD',
    messageKey: 'Blog.InvalidTranslationPayload',
    status: HttpStatus.BAD_GATEWAY,
    description: 'AI translation payload is invalid JSON',
  },
} as const satisfies Record<string, ErrorMetadata>;

export type BlogErrorKey = keyof typeof BLOG_ERROR_REGISTRY;
