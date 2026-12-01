import { Module } from '@nestjs/common';
import { HRService } from './hr.service';
import { HRController } from './hr.controller';
import { HRRepository } from './hr.repo';

@Module({
  controllers: [HRController],
  providers: [HRService, HRRepository],
  exports: [HRService],
})
export class HRModule {}
