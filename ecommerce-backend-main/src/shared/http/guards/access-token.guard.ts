import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

import { TokenService } from '../../platform/services/token.service';
import {
  REQUEST_USER_KEY,
  UserStatus,
} from '../../foundation/constants/auth.constant';
import { PrismaService } from '../../platform/services/prisma.service';
import { AuthErrors } from 'src/routes/auth/auth.exception';

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(
    private readonly tokenService: TokenService,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const accessToken = this.extractTokenFromHeader(request);

    if (!accessToken) {
      throw AuthErrors.AccessTokenMissing();
    }

    const decodedToken = await this.tokenService
      .verifyAccessToken(accessToken)
      .catch(() => {
        throw AuthErrors.InvalidAccessToken();
      });
    const active = await this.prisma.user.findFirst({
      where: {
        id: decodedToken.userId,
        deletedAt: null,
        status: UserStatus.ACTIVE,
      },
      select: { id: true },
    });
    if (!active) throw AuthErrors.AccountDisabled();
    request[REQUEST_USER_KEY] = decodedToken;
    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const authorizationHeader = request.headers.authorization;
    const headerValue = Array.isArray(authorizationHeader)
      ? authorizationHeader[0]
      : authorizationHeader;

    return headerValue?.split(' ')[1];
  }
}
