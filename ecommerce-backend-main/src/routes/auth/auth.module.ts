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

@Module({
  imports: [RoleModule],
  providers: [
    AuthService,
    AuthRepository,
    TwoFactorAuthService,
    GoogleOAuthConfigGuard,
    FacebookOAuthConfigGuard,
    GoogleStrategy,
    FacebookStrategy,
  ],
  controllers: [AuthController],
})
export class AuthModule {}
