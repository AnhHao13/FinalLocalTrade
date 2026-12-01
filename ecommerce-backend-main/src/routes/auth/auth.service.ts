import { HttpException, Injectable, Logger } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { addMilliseconds } from 'date-fns';
import ms from 'ms';

import {
  TypeOfVerificationCode,
  SocialProvider,
  UserStatus,
  authConfig,
  REDIS_KEYS,
  PLACEHOLDER_EMAIL,
} from 'src/shared/foundation';
import {
  generateOTP,
  isNotFoundPrismaError,
  isUniqueConstraintPrismaError,
} from 'src/shared/foundation';
import { QueueService } from 'src/shared/platform';
import { UserRepository } from 'src/shared/data';
import {
  HashingService,
  TokenService,
  EmailService,
  RedisService,
  SmsService,
} from 'src/shared/platform';
import { AccessTokenPayload } from 'src/shared/foundation';

import { AuthRepository } from './auth.repo';
import { AuthenticatedUserType } from './auth.model';
import { AuthErrors } from './auth.exception';
import { TwoFactorAuthService } from './2fa.service';
import { RoleService } from '../role/role.service';
import {
  Disable2FARequestDto,
  FacebookUserType,
  ForgotPasswordDto,
  GoogleUserType,
  LoginRequestDto,
  PhoneLoginRequestDto,
  PhoneSendOTPRequestDto,
  RefreshTokenRequestType,
  RegisterRequestDto,
  SendOTPRequestDto,
} from './dto';
import { AUTH_SUCCESS } from './auth.constants';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly hashingService: HashingService,
    private readonly tokenService: TokenService,
    private readonly roleService: RoleService,
    private readonly authRepository: AuthRepository,
    private readonly userRepository: UserRepository,
    private readonly emailService: EmailService,
    private readonly twoFactorAuthService: TwoFactorAuthService,
    private readonly redisService: RedisService,
    private readonly queueService: QueueService,
    private readonly smsService: SmsService,
  ) {}

  /**
   * Register a new user.
   * Flow: validate OTP → hash password + resolve role (parallel) → create user in transaction → return user
   */
  async register(body: RegisterRequestDto) {
    try {
      // Step 1: Verify the OTP code was valid for registration
      await this.validateVerificationCode({
        email: body.email,
        code: body.code,
        type: TypeOfVerificationCode.REGISTER,
      });

      // Step 2: Hash password and fetch client role ID in parallel
      const [hashedPassword, clientRoleId] = await Promise.all([
        this.hashingService.hash(body.password),
        this.roleService.getClientRoleId(),
      ]);

      // Step 3: Create user + assign role in a single transaction
      const result = await this.authRepository.registerUserTransaction({
        email: body.email,
        name: body.name,
        phoneNumber: body.phoneNumber,
        hashedPassword,
        roleId: clientRoleId,
      });

      if (!result.success) throw result.error;

      this.logger.log(`User registered: ${result.data.id}`);

      // Step 4: If phone number provided, check for phone-only placeholder and merge its data
      if (body.phoneNumber) {
        const placeholder = await this.authRepository.findPhonePlaceholderUser(
          body.phoneNumber,
        );

        if (placeholder) {
          const mergeResult =
            await this.authRepository.mergePhoneUserIntoEmailUser(
              placeholder.id,
              result.data.id,
            );

          if (mergeResult.success) {
            this.logger.log(
              `Merged phone placeholder userId=${placeholder.id} into registered userId=${result.data.id}`,
            );
          } else {
            // Non-fatal: user is registered, but old phone data wasn't merged
            this.logger.error(
              `Failed to merge placeholder userId=${placeholder.id} during registration`,
              mergeResult.error,
            );
          }
        }
      }

      return result.data;
    } catch (error) {
      if (isUniqueConstraintPrismaError(error)) {
        this.logger.warn(`Registration failed - email exists: ${body.email}`);
        throw AuthErrors.EmailAlreadyExists();
      }
      this.logger.error(`Registration failed: ${body.email}`, error);
      throw error;
    }
  }

  /**
   * Send OTP verification code.
   * Flow: validate user state → generate OTP → persist code → enqueue email (fallback: sync send)
   */
  async sendOTP(body: SendOTPRequestDto) {
    // Step 1: Check user existence based on OTP type
    const existingUser = await this.userRepository.findUnique({
      email: body.email,
    });

    if (body.type === TypeOfVerificationCode.REGISTER && existingUser) {
      throw AuthErrors.EmailAlreadyExists();
    }

    if (body.type !== TypeOfVerificationCode.REGISTER && !existingUser) {
      throw AuthErrors.EmailNotFound();
    }

    // Step 1b: Block BLOCKED users from receiving OTPs (except REGISTER)
    if (existingUser && existingUser.status === UserStatus.BLOCKED) {
      throw AuthErrors.AccountDisabled();
    }

    // Step 2: Generate OTP and store with expiry
    const otpCode = generateOTP();
    const expiresAt = addMilliseconds(new Date(), ms(authConfig.OTP_EXPIRY));

    await this.authRepository.createVerificationCode({
      email: body.email,
      code: otpCode,
      type: body.type,
      expiresAt,
    });

    // Step 3: Send email via BullMQ (async with retries), fallback to sync if queue fails
    try {
      await this.queueService.enqueueOTPEmail({
        email: body.email,
        code: otpCode,
      });
    } catch {
      this.logger.warn(
        `Queue unavailable, sending OTP synchronously to ${body.email}`,
      );
      const emailResult = await this.emailService.sendOTP({
        email: body.email,
        code: otpCode,
      });
      if (emailResult.error) {
        this.logger.error(
          `Failed to send OTP: ${body.email}`,
          emailResult.error,
        );
        throw AuthErrors.EmailSendFailed();
      }
    }

    this.logger.log(`OTP sent to ${body.email}`);
    return { message: AUTH_SUCCESS.OTP_SENT };
  }

  /**
   * Login with email/password.
   * Flow: check lockout → verify credentials → verify 2FA (if enabled) → clear lockout → upsert device → issue tokens
   */
  async login(body: LoginRequestDto & { userAgent: string; ip: string }) {
    // Step 1: Check if account is locked due to too many failed attempts
    if (await this.isAccountLockedOut(body.email)) {
      this.logger.warn(`Login blocked - account locked: ${body.email}`);
      throw AuthErrors.AccountLockedOut();
    }

    // Step 2: Find user with role info
    const user = await this.authRepository.findUniqueUserIncludeRole({
      email: body.email,
    });

    if (!user) {
      await this.recordFailedLoginAttempt(body.email);
      throw AuthErrors.InvalidCredentials();
    }

    // Step 3: Verify password
    const isPasswordValid = await this.hashingService.compare(
      body.password,
      user.password,
    );

    if (!isPasswordValid) {
      await this.recordFailedLoginAttempt(body.email);
      this.logger.warn(`Login failed - invalid password: ${body.email}`);
      throw AuthErrors.InvalidCredentials();
    }

    // Step 4: Check user status — block BLOCKED/INACTIVE users
    if (
      user.status === UserStatus.BLOCKED ||
      user.status === UserStatus.INACTIVE
    ) {
      this.logger.warn(`Login blocked - user ${user.status}: ${body.email}`);
      throw AuthErrors.AccountDisabled();
    }

    // Step 5: Verify 2FA if user has TOTP enabled
    if (user.totpSecret) {
      await this.verifyTwoFactorAuth({
        email: user.email,
        totpSecret: user.totpSecret,
        totpCode: body.totpCode,
        backupCode: body.code,
        type: TypeOfVerificationCode.LOGIN,
      });
    }

    // Step 6: Clear lockout + register device in parallel
    const [, device] = await Promise.all([
      this.clearFailedLoginAttempts(body.email),
      this.authRepository.upsertDevice({
        userId: user.id,
        userAgent: body.userAgent,
        ip: body.ip,
      }),
    ]);

    const tokens = await this.generateAuthTokens(
      this.toAccessTokenPayload(user, device.id),
    );

    this.logger.log(`Login successful: userId=${user.id}`);

    return tokens;
  }

  /**
   * Refresh access token using a valid refresh token.
   * Flow: verify JWT → validate token in DB → rotate token (transaction) → issue new pair
   */
  async refreshToken({
    refreshToken,
    userAgent,
    ip,
  }: RefreshTokenRequestType & { userAgent: string; ip: string }) {
    try {
      // Step 1: Verify JWT signature and extract userId
      const { userId } =
        await this.tokenService.verifyRefreshToken(refreshToken);

      // Step 2: Ensure token exists in DB (not revoked)
      const existingToken =
        await this.authRepository.findUniqueRefreshTokenIncludeUserRole({
          token: refreshToken,
        });

      if (!existingToken) throw AuthErrors.RefreshTokenRevoked();

      // Step 3: Check user status — revoke refresh for BLOCKED/INACTIVE/deleted users
      if (
        existingToken.user.status === UserStatus.BLOCKED ||
        existingToken.user.status === UserStatus.INACTIVE ||
        existingToken.user.deletedAt !== null
      ) {
        this.logger.warn(
          `Refresh blocked - user ${existingToken.user.status}: userId=${existingToken.user.id}`,
        );
        throw AuthErrors.AccountDisabled();
      }

      // Step 4: Rotate refresh token in transaction (delete old → create new device record)
      const result = await this.authRepository.refreshTokenTransaction({
        deviceId: existingToken.deviceId,
        refreshToken,
        ip,
        userAgent,
      });

      if (!result.success) throw result.error;

      const tokens = await this.generateAuthTokens({
        userId,
        deviceId: result.data.deviceId,
        roleId: result.data.roleId,
        roleName: result.data.roleName,
        roleIds: result.data.roleIds,
        roleNames: result.data.roleNames,
      });

      this.logger.log(`Token refreshed: userId=${userId}`);

      return tokens;
    } catch (error) {
      if (error instanceof HttpException) throw error;
      this.logger.error('Token refresh failed', error);
      throw AuthErrors.RefreshTokenRevoked();
    }
  }

  /**
   * Logout by revoking the refresh token and deactivating the device.
   * Idempotent: returns success even if token already deleted.
   */
  async logout(refreshToken: string) {
    try {
      const deletedToken = await this.authRepository.deleteRefreshToken({
        token: refreshToken,
      });

      await this.authRepository.updateDevice(deletedToken.deviceId, {
        isActive: false,
      });

      this.logger.log(`Logged out: userId=${deletedToken.userId}`);

      return { message: AUTH_SUCCESS.LOGOUT };
    } catch (error) {
      if (isNotFoundPrismaError(error)) {
        return { message: AUTH_SUCCESS.LOGOUT };
      }
      this.logger.error('Logout failed', error);
      throw error;
    }
  }

  /**
   * Reset password after OTP verification.
   * Flow: validate user → verify OTP → hash new password → update in transaction (password + delete codes)
   */
  async forgotPassword(body: ForgotPasswordDto) {
    const user = await this.userRepository.findUnique({ email: body.email });
    if (!user) throw AuthErrors.EmailNotFound();

    if (user.status === UserStatus.BLOCKED) {
      throw AuthErrors.AccountDisabled();
    }

    await this.validateVerificationCode({
      email: body.email,
      code: body.code,
      type: TypeOfVerificationCode.FORGOT_PASSWORD,
    });

    const hashedPassword = await this.hashingService.hash(body.newPassword);

    const result = await this.authRepository.forgotPasswordTransaction({
      userId: user.id,
      email: body.email,
      hashedPassword,
    });

    if (!result.success) throw result.error;

    this.logger.log(`Password reset: userId=${user.id}`);

    return { message: AUTH_SUCCESS.PASSWORD_RESET };
  }

  /** Enable TOTP-based 2FA: generate secret → store temp in Redis → return secret + QR URL */
  async setupTwoFactorAuth(userId: number) {
    const user = await this.userRepository.findUnique({ id: userId });
    if (!user) throw AuthErrors.EmailNotFound();
    if (user.totpSecret) throw AuthErrors.TOTPAlreadyEnabled();

    const { secret, otpauthUrl } = this.twoFactorAuthService.generateTOTPSecret(
      user.email,
    );

    // Store secret temporarily in Redis (10 min TTL) — only persisted after user confirms with TOTP code
    const stored = await this.redisService.setWithExpiry(
      REDIS_KEYS.twoFactorSetup(userId),
      secret,
      600,
    );

    if (!stored) {
      this.logger.error(
        `2FA setup failed: Redis unavailable for userId=${userId}`,
      );
      throw AuthErrors.InvalidCredentials();
    }

    this.logger.log(`2FA setup initiated: userId=${userId}`);

    return { secret, url: otpauthUrl };
  }

  /** Confirm 2FA setup by verifying TOTP code against temporary secret, then persist to DB */
  async confirmTwoFactorAuth(userId: number, totpCode: string) {
    const user = await this.userRepository.findUnique({ id: userId });
    if (!user) throw AuthErrors.EmailNotFound();
    if (user.totpSecret) throw AuthErrors.TOTPAlreadyEnabled();

    // Retrieve temp secret from Redis
    const tempSecret = await this.redisService.get(
      REDIS_KEYS.twoFactorSetup(userId),
    );
    if (!tempSecret) throw AuthErrors.OtpExpired();

    // Verify the TOTP code against the temp secret
    const isValid = this.twoFactorAuthService.verifyTOTP({
      email: user.email,
      secret: tempSecret,
      token: totpCode,
    });
    if (!isValid) throw AuthErrors.InvalidTOTPCode();

    // Persist the secret to DB and clean up Redis
    await this.authRepository.updateUser(
      { id: userId },
      { totpSecret: tempSecret },
    );
    await this.redisService.delete(REDIS_KEYS.twoFactorSetup(userId));

    this.logger.log(`2FA confirmed and enabled: userId=${userId}`);

    return { message: AUTH_SUCCESS.TWO_FACTOR_CONFIRMED };
  }

  /** Disable 2FA after verifying current TOTP or backup code */
  async disableTwoFactorAuth(data: Disable2FARequestDto & { userId: number }) {
    const { userId, totpCode, code } = data;

    const user = await this.userRepository.findUnique({ id: userId });
    if (!user) throw AuthErrors.EmailNotFound();
    if (!user.totpSecret) throw AuthErrors.TOTPNotEnabled();

    await this.verifyTwoFactorAuth({
      email: user.email,
      totpSecret: user.totpSecret,
      totpCode,
      backupCode: code,
      type: TypeOfVerificationCode.DISABLE_2FA,
    });

    await this.authRepository.updateUser({ id: userId }, { totpSecret: null });

    this.logger.log(`2FA disabled: userId=${userId}`);

    return { message: AUTH_SUCCESS.TWO_FACTOR_DISABLED };
  }

  /**
   * Handle Google OAuth login.
   * Flow: check SocialAccount → find/create user → link SocialAccount → check status → upsert device → generate tokens
   */
  async handleGoogleLogin(googleUser: GoogleUserType) {
    return this.handleSocialLogin({
      provider: SocialProvider.GOOGLE,
      providerId: googleUser.googleId,
      email: googleUser.email,
      name: googleUser.name,
      avatar: googleUser.avatar,
      userAgent: googleUser.userAgent,
      ip: googleUser.ip,
    });
  }

  /**
   * Handle Facebook OAuth login.
   * Flow: check SocialAccount → find/create user → link SocialAccount → check status → upsert device → generate tokens
   */
  async handleFacebookLogin(facebookUser: FacebookUserType) {
    return this.handleSocialLogin({
      provider: SocialProvider.FACEBOOK,
      providerId: facebookUser.facebookId,
      email: facebookUser.email,
      name: facebookUser.name,
      avatar: facebookUser.avatar,
      userAgent: facebookUser.userAgent,
      ip: facebookUser.ip,
    });
  }

  /**
   * Unified social login handler (Google, Facebook).
   * Flow:
   * 1. Check if SocialAccount already exists → reuse linked user
   * 2. If not, find user by email (for account linking)
   * 3. If no user exists at all, create one
   * 4. Upsert SocialAccount link
   * 5. Check user status (BLOCKED / INACTIVE)
   * 6. Upsert device + generate JWT tokens
   */
  private async handleSocialLogin(data: {
    provider: SocialProvider;
    providerId: string;
    email: string | null;
    name: string | null;
    avatar: string | null;
    userAgent: string;
    ip: string;
  }) {
    const { provider, providerId, email, name, avatar, userAgent, ip } = data;

    // Step 1: Check if this social account is already linked to a user
    const existingSocial = await this.authRepository.findSocialAccount(
      provider,
      providerId,
    );

    let user: AuthenticatedUserType;

    if (existingSocial) {
      // Social account already linked — use the associated user
      user = existingSocial.user;
    } else {
      // Step 2: Try to find existing user by email (account linking)
      let existingUser: AuthenticatedUserType | null = null;
      if (email) {
        existingUser = await this.authRepository.findUniqueUserIncludeRole({
          email,
        });
      }

      if (existingUser) {
        user = existingUser;
      } else {
        // Step 3: Create a new user (first-time social login)
        const randomPassword = randomUUID();
        const [hashedPassword, clientRoleId] = await Promise.all([
          this.hashingService.hash(randomPassword),
          this.roleService.getClientRoleId(),
        ]);

        // For providers that don't return email, generate a placeholder
        const userEmail =
          email ?? PLACEHOLDER_EMAIL.forSocial(provider, providerId);

        user = await this.authRepository.createUserIncludeRole({
          email: userEmail,
          name: name ?? provider,
          phoneNumber: '',
          password: hashedPassword,
          roleId: clientRoleId,
          avatar: avatar || null,
          status: UserStatus.ACTIVE, // Social login = verified identity, activate immediately
        });

        this.logger.log(
          `Social user created: userId=${user.id}, provider=${provider}`,
        );
      }

      // Step 4: Link social account to user
      await this.authRepository.upsertSocialAccount({
        provider,
        providerId,
        userId: user.id,
        email,
        name,
        avatar,
      });
    }

    // Step 5: Enforce user status — block BLOCKED, activate INACTIVE (social = verified identity)
    if (user.status === UserStatus.BLOCKED) {
      this.logger.warn(
        `Social login blocked - user blocked: userId=${user.id}, provider=${provider}`,
      );
      throw AuthErrors.AccountDisabled();
    }

    if (user.status === UserStatus.INACTIVE) {
      await this.authRepository.updateUser(
        { id: user.id },
        { status: UserStatus.ACTIVE },
      );
      this.logger.log(
        `User activated via social login: userId=${user.id}, provider=${provider}`,
      );
    }

    // Step 6: Check if user has 2FA enabled — if so, require TOTP verification before issuing tokens
    if (user.totpSecret) {
      const pendingRolePayload = this.toAccessTokenPayload(user, 0);
      const twoFactorToken = randomUUID();
      await this.redisService.setWithExpiry(
        REDIS_KEYS.socialTwoFactorPending(twoFactorToken),
        JSON.stringify({
          userId: user.id,
          roleId: user.role.id,
          roleName: user.role.name,
          roleIds: pendingRolePayload.roleIds,
          roleNames: pendingRolePayload.roleNames,
          userAgent,
          ip,
        }),
        300, // 5 minutes TTL
      );

      this.logger.log(
        `Social login requires 2FA: userId=${user.id}, provider=${provider}`,
      );

      return { requires2FA: true as const, twoFactorToken };
    }

    // Step 7: Register/update device and generate JWT tokens
    const device = await this.authRepository.upsertDevice({
      userId: user.id,
      userAgent,
      ip,
    });

    const tokens = await this.generateAuthTokens(
      this.toAccessTokenPayload(user, device.id),
    );

    this.logger.log(
      `Social login successful: userId=${user.id}, provider=${provider}`,
    );

    return { requires2FA: false as const, ...tokens };
  }

  /**
   * Verify 2FA for social login.
   * Flow: retrieve pending session from Redis → load user → verify TOTP → upsert device → generate tokens
   */
  async verifySocialTwoFactor(twoFactorToken: string, totpCode: string) {
    // Step 1: Retrieve pending session from Redis
    const pendingJson = await this.redisService.get(
      REDIS_KEYS.socialTwoFactorPending(twoFactorToken),
    );
    if (!pendingJson) throw AuthErrors.OtpExpired();

    const pending = JSON.parse(pendingJson) as {
      userId: number;
      roleId: number;
      roleName: string;
      roleIds: number[];
      roleNames: string[];
      userAgent: string;
      ip: string;
    };

    // Step 2: Load user with totpSecret
    const user = await this.userRepository.findUnique({ id: pending.userId });
    if (!user || !user.totpSecret) throw AuthErrors.InvalidCredentials();

    // Step 3: Verify TOTP code
    const isValid = this.twoFactorAuthService.verifyTOTP({
      email: user.email,
      secret: user.totpSecret,
      token: totpCode,
    });
    if (!isValid) throw AuthErrors.InvalidTOTPCode();

    // Step 4: Clean up Redis
    await this.redisService.delete(
      REDIS_KEYS.socialTwoFactorPending(twoFactorToken),
    );

    // Step 5: Upsert device and generate tokens
    const device = await this.authRepository.upsertDevice({
      userId: pending.userId,
      userAgent: pending.userAgent,
      ip: pending.ip,
    });

    const tokens = await this.generateAuthTokens({
      userId: pending.userId,
      deviceId: device.id,
      roleId: pending.roleId,
      roleName: pending.roleName,
      roleIds: pending.roleIds,
      roleNames: pending.roleNames,
    });

    this.logger.log(`Social 2FA verified: userId=${pending.userId}`);

    return tokens;
  }

  // ──────────────────────────────────────────────
  // Phone Login
  // ──────────────────────────────────────────────

  /**
   * Send OTP to phone number for phone-based login.
   * Flow: generate OTP → store as VerificationCode → send via Twilio SMS (or dev fallback)
   *
   * Delivery strategy (in priority order):
   * 1. Twilio SMS — if configured (TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + TWILIO_PHONE_NUMBER)
   * 2. Dev fallback — logs OTP to console (when Twilio not configured or send fails)
   *
   * Note: The VerificationCode.email field stores the phone number for PHONE_LOGIN type.
   * This is a pragmatic reuse of the existing schema — the field acts as a generic identifier.
   */
  async sendPhoneOTP(body: PhoneSendOTPRequestDto) {
    // Step 0: Check if phone user is blocked
    const existingUser = await this.authRepository.findUserByPhoneNumber(
      body.phoneNumber,
    );
    if (existingUser && existingUser.status === UserStatus.BLOCKED) {
      throw AuthErrors.AccountDisabled();
    }

    // Step 1: Generate OTP and store with expiry
    const otpCode = generateOTP();
    const expiresAt = addMilliseconds(new Date(), ms(authConfig.OTP_EXPIRY));

    await this.authRepository.createVerificationCode({
      email: body.phoneNumber, // Reuse email field as identifier for phone OTP
      code: otpCode,
      type: TypeOfVerificationCode.PHONE_LOGIN,
      expiresAt,
    });

    // Step 2: Send OTP via Twilio SMS (preferred) or dev fallback
    const sent = await this.smsService.sendOTP(body.phoneNumber, otpCode);

    if (sent) {
      this.logger.log(`Phone OTP sent to ${body.phoneNumber}`);
    } else {
      this.logger.warn(
        `SMS send failed for ${body.phoneNumber} — OTP still stored, but user won't receive it`,
      );
      throw AuthErrors.SmsSendFailed();
    }

    return { message: AUTH_SUCCESS.PHONE_OTP_SENT };
  }

  /**
   * Login with phone number + OTP code.
   * Flow: check lockout → verify OTP → find/create user by phone → check status → clear lockout → generate tokens
   */
  async phoneLogin(
    body: PhoneLoginRequestDto & { userAgent: string; ip: string },
  ) {
    const { phoneNumber, code } = body;

    // Step 1: Check if phone is locked out
    if (await this.isPhoneLockedOut(phoneNumber)) {
      this.logger.warn(`Phone login blocked - locked: ${phoneNumber}`);
      throw AuthErrors.AccountLockedOut();
    }

    // Step 2: Verify OTP code
    const verificationCode =
      await this.authRepository.findUniqueVerificationCode({
        email: phoneNumber, // phone stored in email field
        code,
        type: TypeOfVerificationCode.PHONE_LOGIN,
      });

    if (!verificationCode) {
      await this.recordFailedPhoneAttempt(phoneNumber);
      throw AuthErrors.InvalidOtp();
    }

    if (verificationCode.expiresAt < new Date()) {
      throw AuthErrors.OtpExpired();
    }

    // Step 3: Delete used OTP (handle race condition — another request may have consumed it)
    try {
      await this.authRepository.deleteVerificationCode({
        email: phoneNumber,
        type: TypeOfVerificationCode.PHONE_LOGIN,
      });
    } catch (error) {
      if (isNotFoundPrismaError(error)) {
        // OTP was already consumed by a concurrent request
        throw AuthErrors.InvalidOtp();
      }
      throw error;
    }

    // Step 4: Find user by phone number
    // Priority: real email user > phone-only placeholder
    let user = await this.authRepository.findUserByPhoneNumber(phoneNumber);

    if (!user) {
      // Auto-create user for phone-only login (offline POS sync scenario)
      const randomPassword = randomUUID();
      const [hashedPassword, clientRoleId] = await Promise.all([
        this.hashingService.hash(randomPassword),
        this.roleService.getClientRoleId(),
      ]);

      user = await this.authRepository.createPhoneUser({
        phoneNumber,
        name: phoneNumber, // Use phone as default name
        email: PLACEHOLDER_EMAIL.forPhone(phoneNumber),
        hashedPassword,
        roleId: clientRoleId,
      });

      this.logger.log(`Phone user auto-created: userId=${user.id}`);
    } else if (!PLACEHOLDER_EMAIL.isPhonePlaceholder(user.email)) {
      // Real user found — check if a phone-only placeholder also exists and merge
      const placeholder =
        await this.authRepository.findPhonePlaceholderUser(phoneNumber);

      if (placeholder && placeholder.id !== user.id) {
        const mergeResult =
          await this.authRepository.mergePhoneUserIntoEmailUser(
            placeholder.id,
            user.id,
          );

        if (mergeResult.success) {
          this.logger.log(
            `Merged phone placeholder userId=${placeholder.id} into real userId=${user.id}`,
          );
        } else {
          this.logger.error(
            `Failed to merge placeholder userId=${placeholder.id}`,
            mergeResult.error,
          );
        }
      }
    }

    // Step 5: Check user status — block BLOCKED, activate INACTIVE (phone OTP = verified)
    if (user.status === UserStatus.BLOCKED) {
      this.logger.warn(`Phone login blocked - user blocked: ${phoneNumber}`);
      throw AuthErrors.AccountDisabled();
    }

    if (user.status === UserStatus.INACTIVE) {
      await this.authRepository.updateUser(
        { id: user.id },
        { status: UserStatus.ACTIVE },
      );
      this.logger.log(`User activated via phone OTP: userId=${user.id}`);
    }

    // Step 6: Clear lockout + register device in parallel
    const [, device] = await Promise.all([
      this.clearFailedPhoneAttempts(phoneNumber),
      this.authRepository.upsertDevice({
        userId: user.id,
        userAgent: body.userAgent,
        ip: body.ip,
      }),
    ]);

    const tokens = await this.generateAuthTokens(
      this.toAccessTokenPayload(user, device.id),
    );

    this.logger.log(`Phone login successful: userId=${user.id}`);

    return tokens;
  }

  private toAccessTokenPayload(
    user: AuthenticatedUserType,
    deviceId: number,
  ): AccessTokenPayload {
    const roleAssignments = user.userRoles.length
      ? user.userRoles
      : [{ roleId: user.role.id, role: user.role }];

    return {
      userId: user.id,
      deviceId,
      roleId: user.role.id,
      roleName: user.role.name,
      roleIds: Array.from(
        new Set([user.role.id, ...roleAssignments.map((item) => item.roleId)]),
      ),
      roleNames: Array.from(
        new Set([
          user.role.name,
          ...roleAssignments.map((item) => item.role.name),
        ]),
      ),
    };
  }

  /** Sign access + refresh tokens in parallel, then persist refresh token to DB */
  private async generateAuthTokens({
    userId,
    deviceId,
    roleId,
    roleName,
    roleIds,
    roleNames,
  }: AccessTokenPayload) {
    const [accessToken, refreshToken] = await Promise.all([
      this.tokenService.signAccessToken({
        userId,
        deviceId,
        roleId,
        roleName,
        roleIds,
        roleNames,
      }),
      this.tokenService.signRefreshToken({ userId }),
    ]);

    // Calculate expiry from config instead of re-verifying the token we just signed
    const expiresAt = addMilliseconds(
      new Date(),
      ms(authConfig.REFRESH_TOKEN_EXPIRY),
    );

    await this.authRepository.upsertRefreshToken({
      userId,
      deviceId,
      token: refreshToken,
      expiresAt,
    });

    return { accessToken, refreshToken };
  }

  /** Validate OTP code: check existence and expiration */
  private async validateVerificationCode({
    email,
    code,
    type,
  }: {
    email: string;
    code: string;
    type: TypeOfVerificationCode;
  }) {
    const verificationCode =
      await this.authRepository.findUniqueVerificationCode({
        email,
        code,
        type,
      });

    if (!verificationCode) throw AuthErrors.InvalidOtp();
    if (verificationCode.expiresAt < new Date()) throw AuthErrors.OtpExpired();

    return verificationCode;
  }

  /** Verify 2FA via TOTP app code or backup OTP code. At least one must be provided. */
  private async verifyTwoFactorAuth({
    email,
    totpSecret,
    totpCode,
    backupCode,
    type,
  }: {
    email: string;
    totpSecret: string;
    totpCode?: string;
    backupCode?: string;
    type: TypeOfVerificationCode;
  }) {
    if (!totpCode && !backupCode) throw AuthErrors.TwoFactorCodeRequired();

    if (totpCode) {
      const isValid = this.twoFactorAuthService.verifyTOTP({
        email,
        secret: totpSecret,
        token: totpCode,
      });
      if (!isValid) throw AuthErrors.InvalidTOTPCode();
      return;
    }

    if (backupCode) {
      const verified = await this.validateVerificationCode({
        email,
        code: backupCode,
        type,
      });
      await this.authRepository.deleteVerificationCode({ id: verified.id });
      return;
    }
  }

  /** Check Redis for account lockout status. Degrades gracefully if Redis unavailable. */
  private async isAccountLockedOut(email: string): Promise<boolean> {
    if (!this.redisService.isAvailable()) return false;
    const lockoutStatus = await this.redisService.get(
      REDIS_KEYS.lockout(email),
    );
    return lockoutStatus !== null;
  }

  /** Increment failed login counter in Redis; lock account after MAX_LOGIN_ATTEMPTS */
  private async recordFailedLoginAttempt(email: string): Promise<void> {
    if (!this.redisService.isAvailable()) return;

    const attemptCount = await this.redisService.incrementWithExpiry(
      REDIS_KEYS.loginAttempts(email),
      authConfig.LOCKOUT_DURATION_SECONDS,
    );

    if (attemptCount >= authConfig.MAX_LOGIN_ATTEMPTS) {
      await this.redisService.setWithExpiry(
        REDIS_KEYS.lockout(email),
        '1',
        authConfig.LOCKOUT_DURATION_SECONDS,
      );

      this.logger.warn(
        `Account locked after ${attemptCount} failed attempts: ${email}`,
      );
    }
  }

  /** Clear both attempt counter and lockout flag from Redis */
  private async clearFailedLoginAttempts(email: string): Promise<void> {
    if (!this.redisService.isAvailable()) return;
    await Promise.all([
      this.redisService.delete(REDIS_KEYS.loginAttempts(email)),
      this.redisService.delete(REDIS_KEYS.lockout(email)),
    ]);
  }

  // ──────────────────────────────────────────────
  // Phone lockout helpers
  // ──────────────────────────────────────────────

  /** Check Redis for phone login lockout status */
  private async isPhoneLockedOut(phone: string): Promise<boolean> {
    if (!this.redisService.isAvailable()) return false;
    const lockoutStatus = await this.redisService.get(
      REDIS_KEYS.phoneLockout(phone),
    );
    return lockoutStatus !== null;
  }

  /** Increment failed phone login counter in Redis; lock after MAX_LOGIN_ATTEMPTS */
  private async recordFailedPhoneAttempt(phone: string): Promise<void> {
    if (!this.redisService.isAvailable()) return;

    const attemptCount = await this.redisService.incrementWithExpiry(
      REDIS_KEYS.phoneLoginAttempts(phone),
      authConfig.LOCKOUT_DURATION_SECONDS,
    );

    if (attemptCount >= authConfig.MAX_LOGIN_ATTEMPTS) {
      await this.redisService.setWithExpiry(
        REDIS_KEYS.phoneLockout(phone),
        '1',
        authConfig.LOCKOUT_DURATION_SECONDS,
      );

      this.logger.warn(
        `Phone locked after ${attemptCount} failed attempts: ${phone}`,
      );
    }
  }

  /** Clear phone attempt counter and lockout flag from Redis */
  private async clearFailedPhoneAttempts(phone: string): Promise<void> {
    if (!this.redisService.isAvailable()) return;
    await Promise.all([
      this.redisService.delete(REDIS_KEYS.phoneLoginAttempts(phone)),
      this.redisService.delete(REDIS_KEYS.phoneLockout(phone)),
    ]);
  }
}
