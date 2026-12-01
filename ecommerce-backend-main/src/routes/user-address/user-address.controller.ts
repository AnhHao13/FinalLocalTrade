import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
} from '@nestjs/common';
import { ZodSerializerDto } from 'nestjs-zod';

import { ActiveUser, CreatedMessage, OkMessage } from 'src/shared/http';
import { MessageResponseDto } from 'src/shared/http';

import { UserAddressService } from './user-address.service';
import { USER_ADDRESS_SUCCESS } from './user-address.constants';
import {
  CreateUserAddressRequestDto,
  UpdateUserAddressRequestDto,
  UserAddressResponseDto,
  UserAddressListResponseDto,
  UserAddressParamsDto,
} from './dto';

@Controller('profile/addresses')
export class UserAddressController {
  constructor(private readonly userAddressService: UserAddressService) {}

  @Get()
  @ZodSerializerDto(UserAddressListResponseDto)
  getAddresses(@ActiveUser('userId') userId: number) {
    return this.userAddressService.getAddresses(userId);
  }

  @Get(':addressId')
  @ZodSerializerDto(UserAddressResponseDto)
  getAddressById(
    @Param() params: UserAddressParamsDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.userAddressService.getAddressById(userId, params.addressId);
  }

  @Post()
  @ZodSerializerDto(UserAddressResponseDto)
  @CreatedMessage(USER_ADDRESS_SUCCESS.CREATE_SUCCESS)
  createAddress(
    @Body() body: CreateUserAddressRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.userAddressService.createAddress(userId, body);
  }

  @Patch(':addressId')
  @ZodSerializerDto(UserAddressResponseDto)
  @OkMessage(USER_ADDRESS_SUCCESS.UPDATE_SUCCESS)
  updateAddress(
    @Param() params: UserAddressParamsDto,
    @Body() body: UpdateUserAddressRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.userAddressService.updateAddress(
      userId,
      params.addressId,
      body,
    );
  }

  @Put(':addressId/default')
  @ZodSerializerDto(UserAddressResponseDto)
  @OkMessage(USER_ADDRESS_SUCCESS.SET_DEFAULT_SUCCESS)
  setDefaultAddress(
    @Param() params: UserAddressParamsDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.userAddressService.setDefaultAddress(userId, params.addressId);
  }

  @Delete(':addressId')
  @ZodSerializerDto(MessageResponseDto)
  @OkMessage(USER_ADDRESS_SUCCESS.DELETE_SUCCESS)
  async deleteAddress(
    @Param() params: UserAddressParamsDto,
    @ActiveUser('userId') userId: number,
  ) {
    await this.userAddressService.deleteAddress(userId, params.addressId);
  }
}
