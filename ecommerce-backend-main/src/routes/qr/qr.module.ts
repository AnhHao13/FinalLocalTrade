import { Module } from '@nestjs/common';
import { QRController } from './qr.controller';
import { QRService } from './qr.service';
import { QRRepository } from './qr.repo';

@Module({
  controllers: [QRController],
  providers: [QRService, QRRepository],
  exports: [QRService],
})
export class QRModule {}
