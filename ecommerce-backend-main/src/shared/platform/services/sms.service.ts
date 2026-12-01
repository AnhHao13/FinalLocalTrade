import { Injectable, Logger } from '@nestjs/common';
import { envConfig } from '../config';
import Twilio from 'twilio';

@Injectable()
export class SmsService {
  private readonly logger = new Logger(SmsService.name);
  private readonly client: ReturnType<typeof Twilio> | null;
  private readonly fromNumber: string | undefined;

  constructor() {
    const sid = envConfig.TWILIO_ACCOUNT_SID;
    const token = envConfig.TWILIO_AUTH_TOKEN;
    this.fromNumber = envConfig.TWILIO_PHONE_NUMBER;

    if (sid && token && this.fromNumber) {
      this.client = Twilio(sid, token);
      this.logger.log('Twilio SMS client initialized');
    } else {
      this.client = null;
      this.logger.warn(
        'Twilio not configured — SMS will be logged to console (dev mode)',
      );
    }
  }

  /**
   * Check if Twilio SMS is configured and ready to send.
   */
  isConfigured(): boolean {
    return this.client !== null && !!this.fromNumber;
  }

  /**
   * Normalize phone number to E.164 format for Twilio.
   * Converts Vietnamese local format (0xxx) to +84xxx.
   */
  private normalizeToE164(phoneNumber: string): string {
    if (phoneNumber.startsWith('+')) return phoneNumber;
    if (phoneNumber.startsWith('0')) return `+84${phoneNumber.slice(1)}`;
    return `+${phoneNumber}`;
  }

  /**
   * Send an OTP code via SMS.
   * Falls back to console log when Twilio is not configured (dev mode).
   *
   * @returns true if sent successfully, false otherwise
   */
  async sendOTP(phoneNumber: string, otpCode: string): Promise<boolean> {
    const body = `Your verification code is: ${otpCode}. It will expire in 5 minutes.`;
    return this.sendSMS(phoneNumber, body);
  }

  /**
   * Send a custom SMS message.
   * Falls back to console log when Twilio is not configured (dev mode).
   *
   * @returns true if sent successfully, false otherwise
   */
  async sendSMS(phoneNumber: string, body: string): Promise<boolean> {
    if (!this.isConfigured()) {
      this.logger.log(
        `[DEV] SMS to ${phoneNumber}: ${body} — configure TWILIO env vars for production delivery`,
      );
      return true; // Pretend success in dev mode
    }

    try {
      const e164Phone = this.normalizeToE164(phoneNumber);
      const message = await this.client!.messages.create({
        body,
        from: this.fromNumber,
        to: e164Phone,
      });

      this.logger.log(`SMS sent to ${phoneNumber}, SID=${message.sid}`);
      return true;
    } catch (error) {
      this.logger.error(
        `Failed to send SMS to ${phoneNumber}: ${(error as Error).message}`,
      );
      return false;
    }
  }
}
