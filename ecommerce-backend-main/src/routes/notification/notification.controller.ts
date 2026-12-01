import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Query,
} from '@nestjs/common';

import { ActiveUser, OkMessage } from 'src/shared/http';
import type { AccessTokenPayload } from 'src/shared/foundation';

import { NOTIFICATION_SUCCESS } from './notification.constants';
import { NotificationService } from './notification.service';
import { GetNotifsQueryDto } from './dto/get-notifications.dto';

@Controller('notifications')
export class NotificationController {
  constructor(private readonly notificationService: NotificationService) {}

  @Get()
  getMyNotifications(
    @Query() query: GetNotifsQueryDto,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.notificationService.findForUser(
      user.userId,
      query.page,
      query.limit,
    );
  }

  @Patch(':notificationId/read')
  @OkMessage(NOTIFICATION_SUCCESS.READ)
  markRead(
    @Param('notificationId', ParseIntPipe) notificationId: number,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.notificationService.markRead(notificationId, user.userId);
  }

  @Patch('read-all')
  @OkMessage(NOTIFICATION_SUCCESS.ALL_READ)
  markAllRead(@ActiveUser() user: AccessTokenPayload) {
    return this.notificationService.markAllRead(user.userId);
  }

  @Delete(':notificationId')
  @OkMessage(NOTIFICATION_SUCCESS.DELETED)
  deleteNotification(
    @Param('notificationId', ParseIntPipe) notificationId: number,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.notificationService.deleteNotification(
      notificationId,
      user.userId,
    );
  }
}
