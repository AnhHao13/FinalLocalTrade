import { Injectable, Logger } from '@nestjs/common';
import { addMilliseconds } from 'date-fns';
import ms from 'ms';

import {
  TypeOfVerificationCode,
  UserStatus,
  authConfig,
} from 'src/shared/foundation';
import { generateOTP, isUniqueConstraintPrismaError } from 'src/shared/foundation';
import { QueueService } from 'src/shared/platform';
import { UserRepository } from 'src/shared/data';
import { HashingService, EmailService, SmsService } from 'src/shared/platform';

import { AuthRepository } from '../auth.repo';
import { AuthErrors } from '../auth.exception';
import { RoleService } from '../../role/role.service';
import {
  RegisterRequestDto,
  SendOTPRequestDto,
  PhoneSendOTPRequestDto,
} from '../dto';
import { AUTH_SUCCESS } from '../auth.constants';

@Injectable()
export class AuthRegistrationService {
  private readonly logger = new Logger(AuthRegistrationService.name);

  constructor(
    private readonly hashingService: HashingService,
    private readonly roleService: RoleService,
    private readonly authRepository: AuthRepository,
    private readonly userRepository: UserRepository,
    private readonly emailService: EmailService,
    private readonly queueService: QueueService,
    private readonly smsService: SmsService,
  ) {}

  async register(body: RegisterRequestDto) {
    try {
      await this.validateVerificationCode({
        email: body.email,
        code: body.code,
        type: TypeOfVerificationCode.REGISTER,
      });

      const [hashedPassword, clientRoleId] = await Promise.all([
        this.hashingService.hash(body.password),
        this.roleService.getClientRoleId(),
      ]);

      const result = await this.authRepository.registerUserTransaction({
        email: body.email,
        name: body.name,
        phoneNumber: body.phoneNumber,
        hashedPassword,
        roleId: clientRoleId,
      });

      if (!result.success) throw result.error;

      this.logger.log(`User registered: ${result.data.id}`);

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

  async sendOTP(body: SendOTPRequestDto) {
    const existingUser = await this.userRepository.findUnique({
      email: body.email,
    });

    if (body.type === TypeOfVerificationCode.REGISTER && existingUser) {
      throw AuthErrors.EmailAlreadyExists();
    }

    if (body.type !== TypeOfVerificationCode.REGISTER && !existingUser) {
      throw AuthErrors.EmailNotFound();
    }

    if (existingUser && existingUser.status === UserStatus.BLOCKED) {
      throw AuthErrors.AccountDisabled();
    }

    const otpCode = generateOTP();
    const expiresAt = addMilliseconds(new Date(), ms(authConfig.OTP_EXPIRY));

    await this.authRepository.createVerificationCode({
      email: body.email,
      code: otpCode,
      type: body.type,
      expiresAt,
    });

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

  async sendPhoneOTP(body: PhoneSendOTPRequestDto) {
    const existingUser = await this.authRepository.findUserByPhoneNumber(
      body.phoneNumber,
    );
    if (existingUser && existingUser.status === UserStatus.BLOCKED) {
      throw AuthErrors.AccountDisabled();
    }

    const otpCode = generateOTP();
    const expiresAt = addMilliseconds(new Date(), ms(authConfig.OTP_EXPIRY));

    await this.authRepository.createVerificationCode({
      email: body.phoneNumber,
      code: otpCode,
      type: TypeOfVerificationCode.PHONE_LOGIN,
      expiresAt,
    });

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

  async validateVerificationCode({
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
}
