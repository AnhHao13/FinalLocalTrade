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

import {
  ActiveUser,
  CreatedMessage,
  IsPublic,
  OkMessage,
} from 'src/shared/http';
import type { AccessTokenPayload } from 'src/shared/foundation';

import { BANNER_SUCCESS } from './banner.constants';
import { BannerService } from './banner.service';
import {
  CreateBannerDto,
  GetBannersQueryDto,
  UpdateBannerDto,
  BannerIdParamDto,
} from './dto/banner.dto';

@Controller()
export class BannerController {
  constructor(private readonly bannerService: BannerService) {}

  // ─── Public ─────────────────────────────────────────────────────────────

  @Get('banners')
  @IsPublic()
  getActiveBanners(@Query() query: GetBannersQueryDto) {
    return this.bannerService.getActiveBanners(query);
  }

  // ─── Admin ───────────────────────────────────────────────────────────────

  @Get('admin/banners')
  getAllBanners(@Query() query: GetBannersQueryDto) {
    return this.bannerService.getAllBanners(query);
  }

  @Post('admin/banners')
  @CreatedMessage(BANNER_SUCCESS.CREATED)
  createBanner(
    @Body() body: CreateBannerDto,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.bannerService.createBanner(body, user.userId);
  }

  @Patch('admin/banners/:bannerId')
  @OkMessage(BANNER_SUCCESS.UPDATED)
  updateBanner(
    @Param() params: BannerIdParamDto,
    @Body() body: UpdateBannerDto,
  ) {
    return this.bannerService.updateBanner(params.bannerId, body);
  }

  @Delete('admin/banners/:bannerId')
  @OkMessage(BANNER_SUCCESS.DELETED)
  deleteBanner(@Param() params: BannerIdParamDto) {
    return this.bannerService.deleteBanner(params.bannerId);
  }
}
