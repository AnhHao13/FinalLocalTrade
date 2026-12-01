import { HttpException, Injectable, Logger } from '@nestjs/common';
import { addMilliseconds } from 'date-fns';
import ms from 'ms';

import { authConfig, UserStatus } from 'src/shared/foundation';
import { isNotFoundPrismaError } from 'src/shared/foundation';
import { TokenService } from 'src/shared/platform';
import { AccessTokenPayload } from 'src/shared/foundation';

import { AuthRepository } from '../auth.repo';
import { AuthenticatedUserType } from '../auth.model';
import { AuthErrors } from '../auth.exception';
import { RefreshTokenRequestType } from '../dto';
import { AUTH_SUCCESS } from '../auth.constants';

@Injectable()
export class AuthTokenService {
  private readonly logger = new Logger(AuthTokenService.name);

  constructor(
    private readonly tokenService: TokenService,
    private readonly authRepository: AuthRepository,
  ) {}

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

  toAccessTokenPayload(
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
  async generateAuthTokens({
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
}
