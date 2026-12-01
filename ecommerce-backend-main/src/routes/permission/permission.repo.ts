import { Injectable } from '@nestjs/common';

import { BaseRepository } from 'src/shared/data';
import { PrismaService } from 'src/shared/platform';

import { PermissionType } from './permission.model';
import {
  PERMISSION_ALLOWED_FILTER_FIELDS,
  PERMISSION_ALLOWED_SORT_FIELDS,
  CreatePermissionRequestType,
  UpdatePermissionRequestType,
} from './dto';

@Injectable()
export class PermissionRepository extends BaseRepository<
  PermissionType,
  CreatePermissionRequestType,
  UpdatePermissionRequestType
> {
  protected readonly modelName = 'permission';

  constructor(prismaService: PrismaService) {
    super(prismaService, {
      allowedFilterFields: PERMISSION_ALLOWED_FILTER_FIELDS,
      allowedSortFields: PERMISSION_ALLOWED_SORT_FIELDS,
    });
  }
}
