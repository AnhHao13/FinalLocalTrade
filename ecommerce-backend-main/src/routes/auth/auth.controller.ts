import {
  Body,
  Controller,
  Get,
  Logger,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { RealIP } from 'nestjs-real-ip';
import { ZodSerializerDto } from 'nestjs-zod';
import type { Request, Response } from 'express';

import { RateLimitPresets } from 'src/shared/foundation';
import { envConfig } from 'src/shared/platform';
import {
  ActiveUser,
  CreatedMessage,
  IsPublic,
  OkMessage,
  RateLimit,
  UserAgent,
} from 'src/shared/http';
import { EmptyRequestDto, MessageResponseDto } from 'src/shared/http';

import { AuthService } from './auth.service';
import {
  FacebookOAuthConfigGuard,
  GoogleOAuthConfigGuard,
} from './strategies/oauth-config.guard';
import {
  Confirm2FARequestDto,
  Disable2FARequestDto,
  FacebookUserType,
  ForgotPasswordDto,
  GoogleUserType,
  LoginRequestDto,
  LoginResponseDto,
  LogoutRequestDto,
  PhoneLoginRequestDto,
  PhoneLoginResponseDto,
  PhoneSendOTPRequestDto,
  RefreshTokenRequestDto,
  RefreshTokenResponseDto,
  RegisterRequestDto,
  RegisterResponseDto,
  SendOTPRequestDto,
  Setup2FAResponseDto,
  VerifySocial2FARequestDto,
} from './dto';
import { AUTH_ERROR_REGISTRY, AUTH_SUCCESS } from './auth.constants';

@Controller('auth')
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @ZodSerializerDto(RegisterResponseDto)
  @CreatedMessage(AUTH_SUCCESS.REGISTER)
  @IsPublic()
  @RateLimit(RateLimitPresets.STRICT)
  register(@Body() body: RegisterRequestDto) {
    return this.authService.register(body);
  }

  @Post('otp')
  @IsPublic()
  @OkMessage(AUTH_SUCCESS.OTP_SENT)
  @ZodSerializerDto(MessageResponseDto)
  @RateLimit(RateLimitPresets.OTP)
  sendOTP(@Body() body: SendOTPRequestDto) {
    return this.authService.sendOTP(body);
  }

  @Post('login')
  @IsPublic()
  @OkMessage(AUTH_SUCCESS.LOGIN)
  @ZodSerializerDto(LoginResponseDto)
  @RateLimit(RateLimitPresets.STRICT)
  login(
    @Body() body: LoginRequestDto,
    @UserAgent() userAgent: string,
    @RealIP() ip: string,
  ) {
    return this.authService.login({ ...body, userAgent, ip });
  }

  @Post('refresh-token')
  @IsPublic()
  @OkMessage(AUTH_SUCCESS.REFRESH_TOKEN)
  @ZodSerializerDto(RefreshTokenResponseDto)
  @RateLimit(RateLimitPresets.STANDARD)
  refreshToken(
    @Body() body: RefreshTokenRequestDto,
    @UserAgent() userAgent: string,
    @RealIP() ip: string,
  ) {
    return this.authService.refreshToken({
      refreshToken: body.refreshToken,
      userAgent,
      ip,
    });
  }

  @Post('logout')
  @OkMessage(AUTH_SUCCESS.LOGOUT)
  @ZodSerializerDto(MessageResponseDto)
  logout(@Body() body: LogoutRequestDto) {
    return this.authService.logout(body.refreshToken);
  }

  @Post('forgot-password')
  @IsPublic()
  @OkMessage(AUTH_SUCCESS.PASSWORD_RESET)
  @ZodSerializerDto(MessageResponseDto)
  @RateLimit(RateLimitPresets.STRICT)
  forgotPassword(@Body() body: ForgotPasswordDto) {
    return this.authService.forgotPassword(body);
  }

  @Post('2fa/setup')
  @OkMessage(AUTH_SUCCESS.TWO_FACTOR_SETUP)
  @ZodSerializerDto(Setup2FAResponseDto)
  @RateLimit(RateLimitPresets.STRICT)
  setup2FA(@Body() _: EmptyRequestDto, @ActiveUser('userId') userId: number) {
    return this.authService.setupTwoFactorAuth(userId);
  }

  @Post('2fa/confirm')
  @OkMessage(AUTH_SUCCESS.TWO_FACTOR_CONFIRMED)
  @ZodSerializerDto(MessageResponseDto)
  @RateLimit(RateLimitPresets.STRICT)
  confirm2FA(
    @Body() body: Confirm2FARequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.authService.confirmTwoFactorAuth(userId, body.totpCode);
  }

  @Post('2fa/disable')
  @OkMessage(AUTH_SUCCESS.TWO_FACTOR_DISABLED)
  @ZodSerializerDto(MessageResponseDto)
  @RateLimit(RateLimitPresets.STRICT)
  disable2FA(
    @Body() body: Disable2FARequestDto,
    @ActiveUser('userId') userId: number,
  ) {
    return this.authService.disableTwoFactorAuth({
      userId,
      ...body,
    });
  }

  @Post('2fa/verify-social')
  @IsPublic()
  @OkMessage(AUTH_SUCCESS.LOGIN)
  @ZodSerializerDto(LoginResponseDto)
  @RateLimit(RateLimitPresets.STRICT)
  verifySocial2FA(@Body() body: VerifySocial2FARequestDto) {
    return this.authService.verifySocialTwoFactor(
      body.twoFactorToken,
      body.totpCode,
    );
  }

  // ──────────────────────────────────────────────
  // Google OAuth
  // ──────────────────────────────────────────────

  @Get('google')
  @IsPublic()
  @UseGuards(GoogleOAuthConfigGuard, AuthGuard('google'))
  googleLogin() {}

  @Get('google/callback')
  @IsPublic()
  @UseGuards(GoogleOAuthConfigGuard, AuthGuard('google'))
  async googleCallback(@Res() res: Response, @Req() req: Request) {
    const googleUser = req.user as GoogleUserType | undefined;
    const redirectUri = envConfig.GOOGLE_CLIENT_REDIRECT_URI ?? '/';

    if (!googleUser) {
      this.logger.error('Google authentication failed: user not found');
      return res.redirect(
        `${redirectUri}?errorCode=${AUTH_ERROR_REGISTRY.GOOGLE_AUTH_FAILED.errorCode}`,
      );
    }

    try {
      const data = await this.authService.handleGoogleLogin(googleUser);

      if (data.requires2FA) {
        return res.redirect(
          `${redirectUri}?twoFactorToken=${data.twoFactorToken}`,
        );
      }

      return res.redirect(
        `${redirectUri}?accessToken=${data.accessToken}&refreshToken=${data.refreshToken}`,
      );
    } catch (error) {
      this.logger.error(
        `Error during Google callback: ${googleUser.email}`,
        error,
      );
      return res.redirect(
        `${redirectUri}?errorCode=${AUTH_ERROR_REGISTRY.GOOGLE_AUTH_FAILED.errorCode}`,
      );
    }
  }

  // ──────────────────────────────────────────────
  // Facebook OAuth
  // ──────────────────────────────────────────────

  @Get('facebook')
  @IsPublic()
  @UseGuards(FacebookOAuthConfigGuard, AuthGuard('facebook'))
  facebookLogin() {}

  @Get('facebook/callback')
  @IsPublic()
  @UseGuards(FacebookOAuthConfigGuard, AuthGuard('facebook'))
  async facebookCallback(@Res() res: Response, @Req() req: Request) {
    const facebookUser = req.user as FacebookUserType | undefined;
    const redirectUri =
      envConfig.FACEBOOK_CLIENT_REDIRECT_URI ??
      envConfig.GOOGLE_CLIENT_REDIRECT_URI ??
      '/';

    if (!facebookUser) {
      this.logger.error('Facebook authentication failed: user not found');
      return res.redirect(
        `${redirectUri}?errorCode=${AUTH_ERROR_REGISTRY.FACEBOOK_AUTH_FAILED.errorCode}`,
      );
    }

    try {
      const data = await this.authService.handleFacebookLogin(facebookUser);

      if (data.requires2FA) {
        return res.redirect(
          `${redirectUri}?twoFactorToken=${data.twoFactorToken}`,
        );
      }

      return res.redirect(
        `${redirectUri}?accessToken=${data.accessToken}&refreshToken=${data.refreshToken}`,
      );
    } catch (error) {
      this.logger.error(
        `Error during Facebook callback: ${facebookUser.email}`,
        error,
      );
      return res.redirect(
        `${redirectUri}?errorCode=${AUTH_ERROR_REGISTRY.FACEBOOK_AUTH_FAILED.errorCode}`,
      );
    }
  }

  // ──────────────────────────────────────────────
  // Phone Login
  // ──────────────────────────────────────────────

  @Post('phone/send-otp')
  @IsPublic()
  @OkMessage(AUTH_SUCCESS.PHONE_OTP_SENT)
  @ZodSerializerDto(MessageResponseDto)
  @RateLimit(RateLimitPresets.OTP)
  sendPhoneOTP(@Body() body: PhoneSendOTPRequestDto) {
    return this.authService.sendPhoneOTP(body);
  }

  @Post('phone/login')
  @IsPublic()
  @OkMessage(AUTH_SUCCESS.PHONE_LOGIN)
  @ZodSerializerDto(PhoneLoginResponseDto)
  @RateLimit(RateLimitPresets.STRICT)
  phoneLogin(
    @Body() body: PhoneLoginRequestDto,
    @UserAgent() userAgent: string,
    @RealIP() ip: string,
  ) {
    return this.authService.phoneLogin({ ...body, userAgent, ip });
  }
}
