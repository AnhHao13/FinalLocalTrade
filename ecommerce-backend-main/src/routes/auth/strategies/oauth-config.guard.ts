import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';

import { envConfig } from 'src/shared/platform';

import { AuthErrors } from '../auth.exception';

@Injectable()
export class GoogleOAuthConfigGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    void context;
    const isConfigured = Boolean(
      envConfig.GOOGLE_CLIENT_ID &&
      envConfig.GOOGLE_CLIENT_SECRET &&
      envConfig.GOOGLE_REDIRECT_URI &&
      envConfig.GOOGLE_CLIENT_REDIRECT_URI,
    );

    if (!isConfigured) {
      throw AuthErrors.GoogleAuthUnavailable();
    }

    return true;
  }
}

@Injectable()
export class FacebookOAuthConfigGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    void context;
    const isConfigured = Boolean(
      envConfig.FACEBOOK_APP_ID &&
      envConfig.FACEBOOK_APP_SECRET &&
      envConfig.FACEBOOK_REDIRECT_URI &&
      envConfig.FACEBOOK_CLIENT_REDIRECT_URI,
    );

    if (!isConfigured) {
      throw AuthErrors.FacebookAuthUnavailable();
    }

    return true;
  }
}
