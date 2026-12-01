// src/shared/foundation/types/notification.type.ts

/** Supported notification delivery channels */
export type NotificationChannel =
  | 'email'
  | 'sms'
  | 'push'
  | 'websocket'
  | 'in_app';

/** Priority levels for notification delivery */
export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent';

/** Payload for sending a notification */
export interface NotificationPayload {
  /** Delivery channel */
  channel: NotificationChannel;
  /** Recipient identifier (email, phone, userId, etc.) */
  recipient: string;
  /** Template name or key for i18n-compatible rendering */
  template: string;
  /** Template variables */
  data: Record<string, unknown>;
  /** Delivery priority (default: 'normal') */
  priority?: NotificationPriority;
  /** Schedule delivery at a future time */
  scheduledAt?: Date;
  /** Optional metadata for tracking / correlation */
  metadata?: Record<string, unknown>;
}

/** Result of a notification send operation */
export interface NotificationResult {
  success: boolean;
  /** Provider-specific message ID */
  messageId?: string;
  /** Error details if failed */
  error?: string;
  /** Channel used for delivery */
  channel: NotificationChannel;
}
