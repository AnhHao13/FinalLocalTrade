import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { EmailService } from '../services/email.service';
import { QUEUE_NAMES, JOB_NAMES } from './queue.constants';

export interface SendOTPJobData {
  email: string;
  code: string;
}

@Processor(QUEUE_NAMES.EMAIL)
export class EmailProcessor extends WorkerHost {
  private readonly logger = new Logger(EmailProcessor.name);

  constructor(private readonly emailService: EmailService) {
    super();
  }

  async process(job: Job<SendOTPJobData>): Promise<void> {
    switch (job.name) {
      case JOB_NAMES.EMAIL.SEND_OTP:
        await this.handleSendOTP(job.data);
        break;
      default:
        this.logger.warn(`Unknown job name: ${job.name}`);
    }
  }

  private async handleSendOTP(data: SendOTPJobData): Promise<void> {
    this.logger.log(`Sending OTP to ${data.email}`);

    const result = await this.emailService.sendOTP(data);

    if (result.error) {
      this.logger.error(`Failed to send OTP to ${data.email}`, result.error);
      throw new Error(`Email send failed: ${result.error.message}`);
    }

    this.logger.log(`OTP sent successfully to ${data.email}`);
  }
}
