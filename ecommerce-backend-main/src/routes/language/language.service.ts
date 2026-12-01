import { Injectable } from '@nestjs/common';

import { CACHE_KEYS, CACHE_TTL } from 'src/shared/foundation';
import {
  isNotFoundPrismaError,
  isUniqueConstraintPrismaError,
} from 'src/shared/foundation';
import { CacheService } from 'src/shared/platform';

import { LanguageRepository } from './language.repo';
import { LanguageErrors } from './language.exception';
import { CreateLanguageRequestDto, UpdateLanguageRequestDto } from './dto';

@Injectable()
export class LanguageService {
  constructor(
    private readonly languageRepository: LanguageRepository,
    private readonly cacheService: CacheService,
  ) {}

  /** Create language and invalidate list cache. Throws on duplicate language code. */
  async createLanguage({
    body,
    createdById,
  }: {
    body: CreateLanguageRequestDto;
    createdById: number;
  }) {
    try {
      const language = await this.languageRepository.createLanguage({
        data: body,
        createdById,
      });
      void this.cacheService.invalidateByPrefix(CACHE_KEYS.language.PREFIX);
      return language;
    } catch (error) {
      if (isUniqueConstraintPrismaError(error)) {
        throw LanguageErrors.LanguageAlreadyExists();
      }
      throw error;
    }
  }

  /** Return all active languages from cache (cache-aside with LONG TTL) */
  async findAllLanguages() {
    const foundLanguages = await this.cacheService.getOrSet(
      CACHE_KEYS.language.all(),
      () => this.languageRepository.findAll(),
      CACHE_TTL.LONG,
    );

    return { items: foundLanguages, total: foundLanguages.length };
  }

  /** Fetch single language with relations, using cache-aside pattern */
  async findLanguageById(id: string) {
    const foundLanguage = await this.cacheService.getOrSet(
      CACHE_KEYS.language.byId(id),
      () => this.languageRepository.findById(id),
      CACHE_TTL.LONG,
    );

    if (!foundLanguage) {
      throw LanguageErrors.LanguageNotFound();
    }

    return foundLanguage;
  }

  /** Update language and invalidate all language cache entries */
  async updateLanguage({
    id,
    body,
    updatedById,
  }: {
    id: string;
    body: UpdateLanguageRequestDto;
    updatedById: number;
  }) {
    try {
      const language = await this.languageRepository.update({
        id,
        data: body,
        updatedById,
      });
      void this.cacheService.invalidateByPrefix(CACHE_KEYS.language.PREFIX);
      return language;
    } catch (error) {
      if (isNotFoundPrismaError(error)) {
        throw LanguageErrors.LanguageNotFound();
      }
      throw error;
    }
  }

  /** Hard-delete language and invalidate cache */
  async deleteLanguage(id: string) {
    try {
      await this.languageRepository.delete(id);
      void this.cacheService.invalidateByPrefix(CACHE_KEYS.language.PREFIX);
    } catch (error) {
      if (isNotFoundPrismaError(error)) {
        throw LanguageErrors.LanguageNotFound();
      }
      throw error;
    }
  }
}
