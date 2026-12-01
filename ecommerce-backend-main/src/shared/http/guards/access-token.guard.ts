import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Request } from 'express';

import { TokenService } from '../../platform/services/token.service';
import { REQUEST_USER_KEY } from '../../foundation/constants/auth.constant';
import { AuthErrors } from 'src/routes/auth/auth.exception';

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(private readonly tokenService: TokenService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const accessToken = this.extractTokenFromHeader(request);

    if (!accessToken) {
      throw AuthErrors.AccessTokenMissing();
    }

    try {
      const decodedToken =
        await this.tokenService.verifyAccessToken(accessToken);
      request[REQUEST_USER_KEY] = decodedToken;
      return true;
    } catch {
      throw AuthErrors.InvalidAccessToken();
    }
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const authorizationHeader = request.headers.authorization;
    const headerValue = Array.isArray(authorizationHeader)
      ? authorizationHeader[0]
      : authorizationHeader;

    return headerValue?.split(' ')[1];
  }
}
