import { Injectable } from '@nestjs/common';
import * as OTPAuth from 'otpauth';

@Injectable()
export class TwoFactorAuthService {
  private static readonly ISSUER = 'Local Trade';

  private createTOTP(email: string, secret?: OTPAuth.Secret) {
    return new OTPAuth.TOTP({
      issuer: TwoFactorAuthService.ISSUER,
      label: email,
      algorithm: 'SHA1',
      digits: 6,
      period: 30,
      secret: secret || new OTPAuth.Secret(),
    });
  }

  generateTOTPSecret(email: string) {
    const totp = this.createTOTP(email);

    return {
      secret: totp.secret.base32,
      otpauthUrl: totp.toString(),
    };
  }

  verifyTOTP({
    email,
    secret,
    token,
  }: {
    email: string;
    secret: string;
    token: string;
  }): boolean {
    const totp = this.createTOTP(email, OTPAuth.Secret.fromBase32(secret));
    const delta = totp.validate({ token, window: 1 });

    return delta !== null;
  }
}
