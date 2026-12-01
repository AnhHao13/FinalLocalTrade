import { Injectable } from '@nestjs/common';
import { Prisma } from 'generated/prisma/client';
import { PrismaService } from 'src/shared/platform';
import { NotificationType } from 'src/shared/foundation';

@Injectable()
export class NotificationRepository {
  constructor(private readonly prisma: PrismaService) {}

  findForUser(userId: number, skip: number, take: number) {
    return this.prisma.notification.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      take,
      skip,
    });
  }

  countForUser(userId: number) {
    return this.prisma.notification.count({ where: { userId } });
  }

  countUnreadForUser(userId: number) {
    return this.prisma.notification.count({
      where: { userId, isRead: false },
    });
  }

  markRead(notificationId: number, userId: number, readAt: Date) {
    return this.prisma.notification.updateMany({
      where: { id: notificationId, userId },
      data: { isRead: true, readAt },
    });
  }

  markAllRead(userId: number, readAt: Date) {
    return this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true, readAt },
    });
  }

  deleteNotification(notificationId: number, userId: number) {
    return this.prisma.notification.deleteMany({
      where: { id: notificationId, userId },
    });
  }

  createNotification(
    userId: number,
    type: NotificationType,
    title: string,
    body: string,
    data?: Record<string, unknown>,
  ) {
    return this.prisma.notification.create({
      data: {
        userId,
        type,
        title,
        body,
        data: data ? (data as unknown as Prisma.InputJsonValue) : undefined,
      },
    });
  }
}
