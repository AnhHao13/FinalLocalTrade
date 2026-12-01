import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
} from '@nestjs/common';

import { IsPublic } from 'src/shared/http';

import { FeatureFlagService } from './feature-flag.service';
import { UpdateFeatureFlagDto, FeatureFlagKeyParamDto } from './dto/feature-flag.dto';

@Controller()
export class FeatureFlagController {
  constructor(private readonly featureFlagService: FeatureFlagService) {}

  // ─── Public: frontend can check which features are enabled ──────────────

  @Get('feature-flags')
  @IsPublic()
  getEnabledFlags() {
    return this.featureFlagService.getAll();
  }

  // ─── Admin: toggle flags ─────────────────────────────────────────────────

  @Patch('admin/feature-flags/:key')
  toggleFlag(
    @Param() params: FeatureFlagKeyParamDto,
    @Body() body: UpdateFeatureFlagDto,
  ) {
    return this.featureFlagService.update(params.key, body.isEnabled);
  }
}
