import { Injectable } from '@nestjs/common';
import { NotificationType } from 'src/shared/foundation';
import { NotificationRepository } from './notification.repo';

@Injectable()
export class NotificationService {
  constructor(private readonly notificationRepo: NotificationRepository) {}

  // ─── Get user's notifications (paginated) ────────────────────────────────

  async findForUser(userId: number, page = 1, limit = 20) {
    const skip = (page - 1) * limit;

    const [items, total] = await Promise.all([
      this.notificationRepo.findForUser(userId, skip, limit),
      this.notificationRepo.countForUser(userId),
    ]);

    const unreadCount = await this.notificationRepo.countUnreadForUser(userId);

    return { items, total, unreadCount };
  }

  // ─── Mark single notification as read ────────────────────────────────────

  markRead(notificationId: number, userId: number) {
    return this.notificationRepo.markRead(notificationId, userId, new Date());
  }

  // ─── Mark all as read ────────────────────────────────────────────────────

  markAllRead(userId: number) {
    return this.notificationRepo.markAllRead(userId, new Date());
  }

  // ─── Delete a notification ────────────────────────────────────────────────

  deleteNotification(notificationId: number, userId: number) {
    return this.notificationRepo.deleteNotification(notificationId, userId);
  }

  // ─── Create a notification (called internally by other services) ──────────

  createNotification(
    userId: number,
    type: NotificationType,
    title: string,
    body: string,
    data?: Record<string, unknown>,
  ) {
    return this.notificationRepo.createNotification(
      userId,
      type,
      title,
      body,
      data,
    );
  }
}
