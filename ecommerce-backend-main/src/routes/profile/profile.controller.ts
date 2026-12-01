import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
} from '@nestjs/common';
import { ZodSerializerDto } from 'nestjs-zod';

import { RateLimitPresets } from 'src/shared/foundation';
import { ActiveUser, OkMessage, RateLimit } from 'src/shared/http';
import { MessageResponseDto } from 'src/shared/http';

import { PROFILE_SUCCESS } from './profile.constants';
import { ProfileService } from './profile.service';
import {
  ChangePasswordRequestDto,
  DevicesResponseDto,
  LinkedAccountsResponseDto,
  ProfileResponseDto,
  SendEmailOTPRequestDto,
  SendPhoneOTPRequestDto,
  UpdateProfileRequestDto,
  VerifyEmailOTPRequestDto,
  VerifyPhoneOTPRequestDto,
} from './dto';

@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  @ZodSerializerDto(ProfileResponseDto)
  getProfile(@ActiveUser('userId') userId: number) {
    return this.profileService.getProfile(userId);
  }

  @Patch()
  @ZodSerializerDto(ProfileResponseDto)
  @OkMessage(PROFILE_SUCCESS.UPDATE_SUCCESS)
  updateProfile(
    @Body() body: UpdateProfileRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.profileService.updateProfile({ userId, data: body });
  }

  @Post('change-password')
  @OkMessage(PROFILE_SUCCESS.PASSWORD_CHANGED)
  @ZodSerializerDto(MessageResponseDto)
  async changePassword(
    @Body() body: ChangePasswordRequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    await this.profileService.changePassword({ userId, data: body });
  }

  // ============ Devices ============

  @Get('devices')
  @ZodSerializerDto(DevicesResponseDto)
  getDevices(@ActiveUser('userId') userId: number) {
    return this.profileService.getDevices(userId);
  }

  @Delete('devices/:deviceId')
  @OkMessage(PROFILE_SUCCESS.DEVICE_REVOKED)
  @ZodSerializerDto(MessageResponseDto)
  async revokeDevice(
    @ActiveUser('userId') userId: number,
    @Param('deviceId', ParseIntPipe) deviceId: number,
  ) {
    await this.profileService.revokeDevice(userId, deviceId);
  }

  @Delete('devices')
  @OkMessage(PROFILE_SUCCESS.ALL_DEVICES_REVOKED)
  @ZodSerializerDto(MessageResponseDto)
  async revokeAllDevices(@ActiveUser('userId') userId: number) {
    await this.profileService.revokeAllDevices(userId);
  }

  // ============ Linked Accounts ============

  @Get('linked-accounts')
  @ZodSerializerDto(LinkedAccountsResponseDto)
  getLinkedAccounts(@ActiveUser('userId') userId: number) {
    return this.profileService.getLinkedAccounts(userId);
  }

  @Delete('linked-accounts/:accountId')
  @OkMessage(PROFILE_SUCCESS.ACCOUNT_UNLINKED)
  @ZodSerializerDto(MessageResponseDto)
  async unlinkAccount(
    @ActiveUser('userId') userId: number,
    @Param('accountId', ParseIntPipe) accountId: number,
  ) {
    await this.profileService.unlinkAccount(userId, accountId);
  }

  // ============ Phone Change ============

  @Post('phone/send-otp')
  @OkMessage(PROFILE_SUCCESS.PHONE_OTP_SENT)
  @ZodSerializerDto(MessageResponseDto)
  @RateLimit(RateLimitPresets.OTP)
  sendPhoneChangeOTP(
    @ActiveUser('userId') userId: number,
    @Body() body: SendPhoneOTPRequestDto,
  ) {
    return this.profileService.sendPhoneChangeOTP(userId, body);
  }

  @Post('phone/verify')
  @OkMessage(PROFILE_SUCCESS.PHONE_CHANGED)
  @ZodSerializerDto(MessageResponseDto)
  @RateLimit(RateLimitPresets.STRICT)
  verifyPhoneChange(
    @ActiveUser('userId') userId: number,
    @Body() body: VerifyPhoneOTPRequestDto,
  ) {
    return this.profileService.verifyPhoneChange(userId, body);
  }

  // ============ Email Change ============

  @Post('email/send-otp')
  @OkMessage(PROFILE_SUCCESS.EMAIL_OTP_SENT)
  @ZodSerializerDto(MessageResponseDto)
  @RateLimit(RateLimitPresets.OTP)
  sendEmailChangeOTP(
    @ActiveUser('userId') userId: number,
    @Body() body: SendEmailOTPRequestDto,
  ) {
    return this.profileService.sendEmailChangeOTP(userId, body);
  }

  @Post('email/verify')
  @OkMessage(PROFILE_SUCCESS.EMAIL_CHANGED)
  @ZodSerializerDto(MessageResponseDto)
  @RateLimit(RateLimitPresets.STRICT)
  verifyEmailChange(
    @ActiveUser('userId') userId: number,
    @Body() body: VerifyEmailOTPRequestDto,
  ) {
    return this.profileService.verifyEmailChange(userId, body);
  }
}
