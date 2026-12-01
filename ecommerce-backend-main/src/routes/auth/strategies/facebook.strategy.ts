import { Injectable } from '@nestjs/common';
import type { Request } from 'express';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-facebook';

import { envConfig } from 'src/shared/platform';

type FacebookProfile = {
  id: string;
  displayName?: string;
  emails?: Array<{ value?: string }>;
  photos?: Array<{ value?: string }>;
};

type FacebookUser = {
  email: string | null;
  name: string;
  avatar: string | null;
  facebookId: string;
  userAgent: string;
  ip: string;
};

type DoneCallback = (error: Error | null, user?: FacebookUser) => void;

@Injectable()
export class FacebookStrategy extends PassportStrategy(Strategy, 'facebook') {
  constructor() {
    super({
      clientID: envConfig.FACEBOOK_APP_ID ?? '',
      clientSecret: envConfig.FACEBOOK_APP_SECRET ?? '',
      callbackURL: envConfig.FACEBOOK_REDIRECT_URI ?? '',
      scope: ['email', 'public_profile'],
      profileFields: ['id', 'emails', 'name', 'displayName', 'photos'],
      passReqToCallback: true,
    });
  }

  validate(
    req: Request,
    _accessToken: string,
    _refreshToken: string,
    profile: FacebookProfile,
    done: DoneCallback,
  ): void {
    const email = profile.emails?.[0]?.value ?? null;

    const facebookUser: FacebookUser = {
      email,
      name: profile.displayName || '',
      avatar: profile.photos?.[0]?.value || null,
      facebookId: profile.id,
      userAgent: req.headers['user-agent'] || 'Unknown',
      ip: req.ip || req.socket.remoteAddress || 'Unknown',
    };

    done(null, facebookUser);
  }
}
