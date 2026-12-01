import { Injectable, Logger } from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { QUEUE_NAMES, JOB_NAMES, JOB_DEFAULTS } from './queue.constants';
import type { SendOTPJobData } from './email.processor';

/**
 * Facade for enqueuing background jobs.
 * Services use this instead of directly interacting with BullMQ queues.
 */
@Injectable()
export class QueueService {
  private readonly logger = new Logger(QueueService.name);

  constructor(
    @InjectQueue(QUEUE_NAMES.EMAIL)
    private readonly emailQueue: Queue,
  ) {}

  /** Enqueue an OTP email for async delivery with retries */
  async enqueueOTPEmail(data: SendOTPJobData): Promise<void> {
    try {
      await this.emailQueue.add(JOB_NAMES.EMAIL.SEND_OTP, data, {
        ...JOB_DEFAULTS,
      });
      this.logger.log(`OTP email job enqueued for ${data.email}`);
    } catch (error) {
      this.logger.error(`Failed to enqueue OTP email for ${data.email}`, error);
      // Re-throw so the caller can fall back to sync send if desired
      throw error;
    }
  }
}
