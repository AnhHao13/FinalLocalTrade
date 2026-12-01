import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ZodSerializerDto } from 'nestjs-zod';

import { ActiveUser, CreatedMessage, OkMessage } from 'src/shared/http';
import { MessageResponseDto } from 'src/shared/http';
import { Filter, Filters, PaginationWithSortDto } from 'src/shared/http';

import { PERMISSION_SUCCESS } from './permission.constants';
import { PermissionService } from './permission.service';
import {
  CreatePermissionRequestDto,
  GetPermissionDetailResponseDto,
  GetPermissionParamsDto,
  GetPermissionsResponseDto,
  UpdatePermissionRequestDto,
} from './dto';

@Controller('permissions')
export class PermissionController {
  constructor(private readonly permissionService: PermissionService) {}

  @Post()
  @ZodSerializerDto(GetPermissionDetailResponseDto)
  @CreatedMessage(PERMISSION_SUCCESS.CREATE_SUCCESS)
  createPermission(
    @Body() body: CreatePermissionRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.permissionService.createPermission({
      data: body,
      createdById: userId,
    });
  }

  @Get()
  @ZodSerializerDto(GetPermissionsResponseDto)
  getPermissions(
    @Query() query: PaginationWithSortDto,
    @Filters() filters: Filter[],
  ) {
    return this.permissionService.getPermissions({ query, filters });
  }

  @Get(':permissionId')
  @ZodSerializerDto(GetPermissionDetailResponseDto)
  getPermissionById(@Param() params: GetPermissionParamsDto) {
    return this.permissionService.getPermissionById(params.permissionId);
  }

  @Patch(':permissionId')
  @ZodSerializerDto(GetPermissionDetailResponseDto)
  @OkMessage(PERMISSION_SUCCESS.UPDATE_SUCCESS)
  updatePermission(
    @Param() params: GetPermissionParamsDto,
    @Body() body: UpdatePermissionRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.permissionService.updatePermission({
      id: params.permissionId,
      data: body,
      updatedById: userId,
    });
  }

  @Delete(':permissionId')
  @ZodSerializerDto(MessageResponseDto)
  @OkMessage(PERMISSION_SUCCESS.DELETE_SUCCESS)
  async deletePermission(
    @Param() params: GetPermissionParamsDto,
    @ActiveUser('userId') userId: number,
  ) {
    await this.permissionService.deletePermission({
      id: params.permissionId,
      deletedById: userId,
    });
  }
}
