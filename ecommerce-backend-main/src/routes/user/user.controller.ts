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

import { USER_SUCCESS } from './user.constants';
import { UserService } from './user.service';
import {
  CreateUserRequestDto,
  GetUserDetailResponseDto,
  GetUserParamsDto,
  GetUsersResponseDto,
  QuickCreateUserRequestDto,
  UpdateUserRequestDto,
} from './dto';

@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Post()
  @ZodSerializerDto(GetUserDetailResponseDto)
  @CreatedMessage(USER_SUCCESS.CREATE_SUCCESS)
  createUser(
    @Body() body: CreateUserRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.userService.createUser({ data: body, createdById: userId });
  }

  /** POS quick-create: seller creates minimal customer account */
  @Post('quick-create')
  @ZodSerializerDto(GetUserDetailResponseDto)
  @CreatedMessage(USER_SUCCESS.QUICK_CREATE_SUCCESS)
  quickCreateUser(
    @Body() body: QuickCreateUserRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.userService.quickCreateUser({
      data: body,
      createdById: userId,
    });
  }

  @Get()
  @ZodSerializerDto(GetUsersResponseDto)
  getUsers(
    @Query() query: PaginationWithSortDto,
    @Filters() filters: Filter[],
  ) {
    return this.userService.getUsers({ query, filters });
  }

  @Get(':userId')
  @ZodSerializerDto(GetUserDetailResponseDto)
  getUserById(@Param() params: GetUserParamsDto) {
    return this.userService.getUserById(params.userId);
  }

  @Patch(':userId')
  @ZodSerializerDto(GetUserDetailResponseDto)
  @OkMessage(USER_SUCCESS.UPDATE_SUCCESS)
  updateUser(
    @Param() params: GetUserParamsDto,
    @Body() body: UpdateUserRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.userService.updateUser({
      id: params.userId,
      data: body,
      updatedById: userId,
    });
  }

  @Delete(':userId')
  @ZodSerializerDto(MessageResponseDto)
  @OkMessage(USER_SUCCESS.DELETE_SUCCESS)
  async deleteUser(
    @Param() params: GetUserParamsDto,
    @ActiveUser('userId') userId: number,
  ) {
    await this.userService.deleteUser({
      id: params.userId,
      deletedById: userId,
    });
  }
}
