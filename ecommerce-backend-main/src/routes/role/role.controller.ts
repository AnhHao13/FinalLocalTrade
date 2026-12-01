import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { ZodSerializerDto } from 'nestjs-zod';

import { ActiveUser, CreatedMessage, OkMessage } from 'src/shared/http';
import { MessageResponseDto } from 'src/shared/http';
import { Filter, Filters, PaginationWithSortDto } from 'src/shared/http';

import { ROLE_SUCCESS } from './role.constants';
import { RoleService } from './role.service';
import {
  AssignPermissionsRequestDto,
  CreateRoleRequestDto,
  GetRoleDetailResponseDto,
  GetRoleParamsDto,
  GetRolesResponseDto,
  UpdateRoleRequestDto,
} from './dto';

@Controller('roles')
export class RoleController {
  constructor(private readonly roleService: RoleService) {}

  @Post()
  @ZodSerializerDto(GetRoleDetailResponseDto)
  @CreatedMessage(ROLE_SUCCESS.CREATE_SUCCESS)
  createRole(
    @Body() body: CreateRoleRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.roleService.createRole({ data: body, createdById: userId });
  }

  @Get()
  @ZodSerializerDto(GetRolesResponseDto)
  getRoles(
    @Query() query: PaginationWithSortDto,
    @Filters() filters: Filter[],
  ) {
    return this.roleService.getRoles({ query, filters });
  }

  @Get(':roleId')
  @ZodSerializerDto(GetRoleDetailResponseDto)
  getRoleById(@Param() params: GetRoleParamsDto) {
    return this.roleService.getRoleById(params.roleId);
  }

  @Patch(':roleId')
  @ZodSerializerDto(GetRoleDetailResponseDto)
  @OkMessage(ROLE_SUCCESS.UPDATE_SUCCESS)
  updateRole(
    @Param() params: GetRoleParamsDto,
    @Body() body: UpdateRoleRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.roleService.updateRole({
      id: params.roleId,
      data: body,
      updatedById: userId,
    });
  }

  @Delete(':roleId')
  @ZodSerializerDto(MessageResponseDto)
  @OkMessage(ROLE_SUCCESS.DELETE_SUCCESS)
  async deleteRole(
    @Param() params: GetRoleParamsDto,
    @ActiveUser('userId') userId: number,
  ) {
    await this.roleService.deleteRole({
      id: params.roleId,
      deletedById: userId,
    });
  }

  @Put(':roleId/permissions')
  @ZodSerializerDto(GetRoleDetailResponseDto)
  @OkMessage(ROLE_SUCCESS.PERMISSIONS_UPDATED)
  setRolePermissions(
    @Param() params: GetRoleParamsDto,
    @Body() body: AssignPermissionsRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.roleService.setRolePermissions({
      roleId: params.roleId,
      data: body,
      updatedById: userId,
    });
  }
}
