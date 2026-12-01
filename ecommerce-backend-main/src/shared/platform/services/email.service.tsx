import { Injectable } from '@nestjs/common';
import { Resend } from 'resend';
import { envConfig } from '../config';
import OTPEmail from 'emails/otp';

@Injectable()
export class EmailService {
  private readonly resend: Resend;

  private static readonly FROM_ADDRESS =
    'LocalTrade <no-reply@localtrade.doanhkhoa.me>';

  constructor() {
    this.resend = new Resend(envConfig.RESEND_API_KEY || '');
  }

  sendOTP(payload: { email: string; code: string }) {
    const subject = '[Local Trade] OTP Verification Code';

    return this.resend.emails.send({
      from: EmailService.FROM_ADDRESS,
      to: [payload.email],
      subject,
      react: <OTPEmail code={payload.code} title={subject} />,
    });
  }
}
