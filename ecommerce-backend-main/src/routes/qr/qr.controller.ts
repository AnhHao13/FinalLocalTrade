import { Body, Controller, Delete, Get, Param, Post } from '@nestjs/common';

import { ActiveUser, IsPublic } from 'src/shared/http';
import type { AccessTokenPayload } from 'src/shared/foundation';

import { QRService } from './qr.service';
import { GenerateQRCodeDto, QRCodeParamDto } from './dto/qr.dto';

@Controller('qr')
export class QRController {
  constructor(private readonly qrService: QRService) {}

  @Post()
  generate(
    @Body() body: GenerateQRCodeDto,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.qrService.generate(body, user.userId);
  }

  @Get(':code')
  @IsPublic()
  resolve(@Param() params: QRCodeParamDto) {
    return this.qrService.resolve(params.code);
  }

  @Delete(':code')
  deactivate(@Param() params: QRCodeParamDto) {
    return this.qrService.deactivate(params.code);
  }
}
