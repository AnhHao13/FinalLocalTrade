import { Injectable, Logger } from '@nestjs/common';
import ms from 'ms';

import {
  authConfig,
  CACHE_KEYS,
  CACHE_TTL,
  REDIS_KEYS,
} from 'src/shared/foundation';
import {
  CacheService,
  HashingService,
  RedisService,
  SmsService,
  EmailService,
} from 'src/shared/platform';
import { generateOTP } from 'src/shared/foundation';
import {
  isForeignKeyConstraintPrismaError,
  isNotFoundPrismaError,
} from 'src/shared/foundation';
import { QueueService } from 'src/shared/platform';

import { ProfileRepository } from './profile.repo';
import { PROFILE_SUCCESS } from './profile.constants';
import { ProfileErrors } from './profile.exception';
import {
  ChangePasswordRequestType,
  UpdateProfileRequestType,
  SendPhoneOTPRequestType,
  VerifyPhoneOTPRequestType,
  SendEmailOTPRequestType,
  VerifyEmailOTPRequestType,
} from './dto';

/** Shape of pending change stored in Redis */
type PendingChange = {
  value: string;
  code: string;
};

@Injectable()
export class ProfileService {
  private readonly logger = new Logger(ProfileService.name);
  private readonly otpTtlSeconds: number;

  constructor(
    private readonly profileRepository: ProfileRepository,
    private readonly hashingService: HashingService,
    private readonly cacheService: CacheService,
    private readonly redisService: RedisService,
    private readonly smsService: SmsService,
    private readonly emailService: EmailService,
    private readonly queueService: QueueService,
  ) {
    this.otpTtlSeconds = Math.floor(ms(authConfig.OTP_EXPIRY) / 1000);
  }

  /**
   * Get authenticated user's profile with role info.
   * Omits sensitive fields (password, totpSecret).
   */
  async getProfile(userId: number) {
    const profile = await this.cacheService.getOrSet(
      CACHE_KEYS.user.profile(userId),
      () => this.profileRepository.findById(userId),
      CACHE_TTL.MEDIUM,
    );

    if (!profile) throw ProfileErrors.NotFound();

    return profile;
  }

  /**
   * Update own profile fields (name, avatar).
   * Users cannot change their own email, role, or status.
   */
  async updateProfile({
    userId,
    data,
  }: {
    userId: number;
    data: UpdateProfileRequestType;
  }) {
    let updated;
    try {
      updated = await this.profileRepository.update(userId, data);
    } catch (error) {
      if (isNotFoundPrismaError(error)) throw ProfileErrors.NotFound();
      if (isForeignKeyConstraintPrismaError(error)) {
        throw ProfileErrors.InvalidLanguage();
      }
      throw error;
    }

    void this.cacheService.invalidate(CACHE_KEYS.user.profile(userId));
    this.logger.log(`Profile updated: userId=${userId}`);

    return updated;
  }

  /**
   * Change own password.
   * Flow: verify current password → check not same → hash new → update → invalidate sessions
   */
  async changePassword({
    userId,
    data,
  }: {
    userId: number;
    data: ChangePasswordRequestType;
  }) {
    const user = await this.profileRepository.findByIdWithPassword(userId);
    if (!user) throw ProfileErrors.NotFound();

    // Verify current password
    const isCurrentValid = await this.hashingService.compare(
      data.currentPassword,
      user.password,
    );
    if (!isCurrentValid) throw ProfileErrors.IncorrectPassword();

    // Ensure new password is different
    const isSame = await this.hashingService.compare(
      data.newPassword,
      user.password,
    );
    if (isSame) throw ProfileErrors.SamePassword();

    // Hash and update
    const hashedPassword = await this.hashingService.hash(data.newPassword);
    await this.profileRepository.updatePassword(userId, hashedPassword);

    // Invalidate all refresh tokens (force re-login on all devices)
    await this.profileRepository.revokeAllSessions(userId);

    void this.cacheService.invalidate(CACHE_KEYS.user.profile(userId));
    this.logger.log(`Password changed: userId=${userId}`);
  }

  // ============ Devices ============

  /**
   * Get all devices for the authenticated user.
   */
  async getDevices(userId: number) {
    return this.profileRepository.getDevices(userId);
  }

  /**
   * Revoke a specific device (logout from that device).
   */
  async revokeDevice(userId: number, deviceId: number) {
    const revoked = await this.profileRepository.revokeDevice(userId, deviceId);
    if (!revoked) throw ProfileErrors.DeviceNotFound();
    this.logger.log(`Device revoked: userId=${userId}, deviceId=${deviceId}`);
  }

  /**
   * Revoke all devices (logout from all devices).
   */
  async revokeAllDevices(userId: number) {
    await this.profileRepository.revokeAllDevices(userId);
    void this.cacheService.invalidate(CACHE_KEYS.user.profile(userId));
    this.logger.log(`All devices revoked: userId=${userId}`);
  }

  // ============ Linked Accounts ============

  /**
   * Get all social accounts linked to the authenticated user.
   */
  async getLinkedAccounts(userId: number) {
    return this.profileRepository.findSocialAccounts(userId);
  }

  /**
   * Unlink a social account from the authenticated user.
   * Prevents unlinking the last authentication method.
   */
  async unlinkAccount(userId: number, accountId: number) {
    // Verify the social account exists and belongs to the user
    const account = await this.profileRepository.findSocialAccountById(
      userId,
      accountId,
    );
    if (!account) throw ProfileErrors.LinkedAccountNotFound();

    // Ensure user has at least one other auth method remaining
    const authMethodCount =
      await this.profileRepository.countAuthMethods(userId);
    if (authMethodCount <= 1) throw ProfileErrors.CannotUnlinkLastAuth();

    await this.profileRepository.deleteSocialAccount(accountId);

    void this.cacheService.invalidate(CACHE_KEYS.user.profile(userId));
    this.logger.log(
      `Social account unlinked: userId=${userId}, accountId=${accountId}, provider=${account.provider}`,
    );
  }

  // ============ Phone Change (OTP via Redis) ============

  /**
   * Send OTP to a new phone number for verification.
   * Stores pending change { phoneNumber, code } in Redis with TTL.
   */
  async sendPhoneChangeOTP(userId: number, data: SendPhoneOTPRequestType) {
    const current = await this.profileRepository.getUserPhoneAndEmail(userId);
    if (!current) throw ProfileErrors.NotFound();

    if (current.phoneNumber === data.phoneNumber) {
      throw ProfileErrors.SamePhone();
    }

    const inUse = await this.profileRepository.isPhoneInUse(
      data.phoneNumber,
      userId,
    );
    if (inUse) throw ProfileErrors.PhoneAlreadyInUse();

    const code = generateOTP();
    const stored = await this.redisService.setWithExpiry(
      REDIS_KEYS.profilePhoneChange(userId),
      { value: data.phoneNumber, code } satisfies PendingChange,
      this.otpTtlSeconds,
    );
    if (!stored) throw ProfileErrors.OtpSendFailed();

    const sent = await this.smsService.sendOTP(data.phoneNumber, code);
    if (!sent) {
      await this.redisService.delete(REDIS_KEYS.profilePhoneChange(userId));
      throw ProfileErrors.OtpSendFailed();
    }

    this.logger.log(`Phone change OTP sent: userId=${userId}`);
    return { message: PROFILE_SUCCESS.PHONE_OTP_SENT };
  }

  /**
   * Verify OTP and apply phone number change.
   */
  async verifyPhoneChange(userId: number, data: VerifyPhoneOTPRequestType) {
    const pending = await this.redisService.getJson<PendingChange>(
      REDIS_KEYS.profilePhoneChange(userId),
    );
    if (!pending || pending.code !== data.code) {
      throw ProfileErrors.InvalidOtp();
    }

    // Re-check uniqueness (race condition guard)
    const inUse = await this.profileRepository.isPhoneInUse(
      pending.value,
      userId,
    );
    if (inUse) throw ProfileErrors.PhoneAlreadyInUse();

    await this.profileRepository.updatePhoneNumber(userId, pending.value);
    await this.redisService.delete(REDIS_KEYS.profilePhoneChange(userId));

    void this.cacheService.invalidate(CACHE_KEYS.user.profile(userId));
    this.logger.log(`Phone number changed: userId=${userId}`);
    return { message: PROFILE_SUCCESS.PHONE_CHANGED };
  }

  // ============ Email Change (OTP via Redis) ============

  /**
   * Send OTP to a new email address for verification.
   * Stores pending change { email, code } in Redis with TTL.
   */
  async sendEmailChangeOTP(userId: number, data: SendEmailOTPRequestType) {
    const current = await this.profileRepository.getUserPhoneAndEmail(userId);
    if (!current) throw ProfileErrors.NotFound();

    if (current.email === data.email) {
      throw ProfileErrors.SameEmail();
    }

    const inUse = await this.profileRepository.isEmailInUse(data.email, userId);
    if (inUse) throw ProfileErrors.EmailAlreadyInUse();

    const code = generateOTP();
    const stored = await this.redisService.setWithExpiry(
      REDIS_KEYS.profileEmailChange(userId),
      { value: data.email, code } satisfies PendingChange,
      this.otpTtlSeconds,
    );
    if (!stored) throw ProfileErrors.OtpSendFailed();

    try {
      await this.queueService.enqueueOTPEmail({ email: data.email, code });
    } catch {
      this.logger.warn(
        `Queue unavailable, sending email change OTP synchronously to ${data.email}`,
      );
      const result = await this.emailService.sendOTP({
        email: data.email,
        code,
      });
      if (result.error) {
        await this.redisService.delete(REDIS_KEYS.profileEmailChange(userId));
        throw ProfileErrors.OtpSendFailed();
      }
    }

    this.logger.log(`Email change OTP sent: userId=${userId}`);
    return { message: PROFILE_SUCCESS.EMAIL_OTP_SENT };
  }

  /**
   * Verify OTP and apply email change.
   */
  async verifyEmailChange(userId: number, data: VerifyEmailOTPRequestType) {
    const pending = await this.redisService.getJson<PendingChange>(
      REDIS_KEYS.profileEmailChange(userId),
    );
    if (!pending || pending.code !== data.code) {
      throw ProfileErrors.InvalidOtp();
    }

    // Re-check uniqueness (race condition guard)
    const inUse = await this.profileRepository.isEmailInUse(
      pending.value,
      userId,
    );
    if (inUse) throw ProfileErrors.EmailAlreadyInUse();

    await this.profileRepository.updateEmail(userId, pending.value);
    await this.redisService.delete(REDIS_KEYS.profileEmailChange(userId));

    void this.cacheService.invalidate(CACHE_KEYS.user.profile(userId));
    this.logger.log(`Email changed: userId=${userId}`);
    return { message: PROFILE_SUCCESS.EMAIL_CHANGED };
  }
}
