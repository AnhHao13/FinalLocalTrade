import { Module } from '@nestjs/common';
import { NotificationService } from './notification.service';
import { NotificationController } from './notification.controller';
import { NotificationGateway } from './notification.gateway';
import { NotificationRepository } from './notification.repo';

@Module({
  controllers: [NotificationController],
  providers: [NotificationService, NotificationGateway, NotificationRepository],
  exports: [NotificationService, NotificationGateway],
})
export class NotificationModule {}
