import { Injectable } from '@nestjs/common';

import { CACHE_KEYS, CACHE_TTL } from 'src/shared/foundation';
import {
  isNotFoundPrismaError,
  isUniqueConstraintPrismaError,
} from 'src/shared/foundation';
import { Filter, PaginationWithSortType } from 'src/shared/http';
import { CacheService } from 'src/shared/platform';

import { PermissionRepository } from './permission.repo';
import { PermissionErrors } from './permission.exception';
import {
  CreatePermissionRequestType,
  UpdatePermissionRequestType,
} from './dto';

@Injectable()
export class PermissionService {
  constructor(
    private readonly permissionRepository: PermissionRepository,
    private readonly cacheService: CacheService,
  ) {}

  /** Paginated list with filter/sort — delegates to BaseRepository */
  async getPermissions({
    query,
    filters = [],
  }: {
    query: PaginationWithSortType;
    filters?: Filter[];
  }) {
    return this.permissionRepository.list(query, filters);
  }

  /** Fetch single permission with cache-aside (MEDIUM TTL) */
  async getPermissionById(id: number) {
    const permission = await this.cacheService.getOrSet(
      CACHE_KEYS.permission.byId(id),
      () => this.permissionRepository.findById(id),
      CACHE_TTL.MEDIUM,
    );

    if (!permission) throw PermissionErrors.NotFoundPermission();

    return permission;
  }

  /** Create permission and invalidate prefix cache. Throws on duplicate path+method. */
  async createPermission({
    data,
    createdById,
  }: {
    data: CreatePermissionRequestType;
    createdById: number;
  }) {
    try {
      const permission = await this.permissionRepository.create({
        data,
        createdById,
      });
      void this.cacheService.invalidateByPrefix(CACHE_KEYS.permission.PREFIX);
      return permission;
    } catch (error) {
      if (isUniqueConstraintPrismaError(error)) {
        throw PermissionErrors.PermissionAlreadyExists();
      }
      throw error;
    }
  }

  /** Update permission and invalidate its specific cache entry */
  async updatePermission({
    id,
    data,
    updatedById,
  }: {
    id: number;
    data: UpdatePermissionRequestType;
    updatedById: number;
  }) {
    try {
      const permission = await this.permissionRepository.update({
        id,
        data,
        updatedById,
      });
      void this.cacheService.invalidate(CACHE_KEYS.permission.byId(id));
      return permission;
    } catch (error) {
      if (isNotFoundPrismaError(error)) {
        throw PermissionErrors.NotFoundPermission();
      }
      if (isUniqueConstraintPrismaError(error)) {
        throw PermissionErrors.PermissionAlreadyExists();
      }
      throw error;
    }
  }

  /** Soft-delete permission and invalidate cache */
  async deletePermission({
    id,
    deletedById,
  }: {
    id: number;
    deletedById: number;
  }) {
    try {
      await this.permissionRepository.delete({ id, deletedById });
      void this.cacheService.invalidate(CACHE_KEYS.permission.byId(id));
    } catch (error) {
      if (isNotFoundPrismaError(error)) {
        throw PermissionErrors.NotFoundPermission();
      }
      throw error;
    }
  }
}
