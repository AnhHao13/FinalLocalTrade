import { Injectable } from '@nestjs/common';
import { render } from '@react-email/components';
import { createTransport, type Transporter } from 'nodemailer';
import OTPEmail from 'emails/otp';

import { SettingsService } from './settings.service';

const NOT_CONFIGURED = 'Dịch vụ email chưa được cấu hình.';

@Injectable()
export class EmailService {
  private cached?: { signature: string; transport: Transporter };

  constructor(private readonly settings: SettingsService) {}

  async sendOTP(payload: { email: string; code: string }) {
    const subject = '[Local Trade] OTP Verification Code';
    try {
      const html = await render(
        <OTPEmail code={payload.code} title={subject} />,
      );
      return {
        data: await this.send(payload.email, subject, { html }),
        error: null,
      };
    } catch (error) {
      return {
        data: null,
        error: {
          message: error instanceof Error ? error.message : String(error),
        },
      };
    }
  }

  async sendNotice(to: string | null, subject: string, text: string) {
    if (!to) return;
    await this.send(to, subject, { text });
  }

  private async send(
    to: string,
    subject: string,
    body: { html: string } | { text: string },
  ) {
    const user = this.settings.get('GMAIL_USER');
    const pass = this.settings.get('GMAIL_APP_PASSWORD')?.replace(/\s+/g, '');
    if (!user || !pass) throw new Error(NOT_CONFIGURED);
    const from = `${this.settings.get('EMAIL_FROM_NAME') ?? 'LocalTrade'} <${user}>`;
    const info = await this.transport(user, pass).sendMail({
      from,
      to,
      subject,
      ...body,
    });
    return { id: info.messageId };
  }

  private transport(user: string, pass: string) {
    const signature = `${user}\n${pass}`;
    if (this.cached?.signature !== signature) {
      this.cached?.transport.close();
      this.cached = {
        signature,
        transport: createTransport({ service: 'gmail', auth: { user, pass } }),
      };
    }
    return this.cached.transport;
  }
}
