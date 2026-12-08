import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { AuthRepository } from './auth.repo';
import { GoogleStrategy } from './strategies/google.strategy';
import { FacebookStrategy } from './strategies/facebook.strategy';
import {
  FacebookOAuthConfigGuard,
  GoogleOAuthConfigGuard,
} from './strategies/oauth-config.guard';
import { TwoFactorAuthService } from './2fa.service';
import { RoleModule } from '../role/role.module';
import { envConfig } from 'src/shared/platform';

@Module({
  imports: [RoleModule],
  providers: [
    AuthService,
    AuthRepository,
    TwoFactorAuthService,
    GoogleOAuthConfigGuard,
    FacebookOAuthConfigGuard,
    ...(envConfig.GOOGLE_CLIENT_ID &&
    envConfig.GOOGLE_CLIENT_SECRET &&
    envConfig.GOOGLE_REDIRECT_URI
      ? [GoogleStrategy]
      : []),
    ...(envConfig.FACEBOOK_APP_ID &&
    envConfig.FACEBOOK_APP_SECRET &&
    envConfig.FACEBOOK_REDIRECT_URI
      ? [FacebookStrategy]
      : []),
  ],
  controllers: [AuthController],
})
export class AuthModule {}
