import { Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy, VerifyCallback } from 'passport-google-oauth20';

import { envConfig } from 'src/shared/platform';

type GoogleProfile = {
  id: string;
  displayName?: string;
  emails?: Array<{ value?: string }>;
  photos?: Array<{ value?: string }>;
};

type GoogleUser = {
  email: string;
  name: string;
  avatar: string | null;
  googleId: string;
  userAgent: string;
  ip: string;
};

@Injectable()
export class GoogleStrategy extends PassportStrategy(Strategy, 'google') {
  constructor() {
    super({
      clientID: envConfig.GOOGLE_CLIENT_ID ?? '',
      clientSecret: envConfig.GOOGLE_CLIENT_SECRET ?? '',
      callbackURL: envConfig.GOOGLE_REDIRECT_URI ?? '',
      scope: ['email', 'profile'],
      state: true,
      passReqToCallback: true,
    });
  }

  validate(
    req: Request,
    _accessToken: string,
    _refreshToken: string,
    profile: GoogleProfile,
    done: VerifyCallback,
  ): void {
    const email = profile.emails?.[0]?.value;

    if (!email) {
      return done(new Error('Auth.GoogleAuthFailed'), undefined);
    }

    const googleUser: GoogleUser = {
      email,
      name: profile.displayName || '',
      avatar: profile.photos?.[0]?.value || null,
      googleId: profile.id,
      userAgent: req.headers['user-agent'] || 'Unknown',
      ip: req.ip || req.socket.remoteAddress || 'Unknown',
    };

    done(null, googleUser);
  }
}
