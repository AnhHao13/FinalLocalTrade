import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { randomUUID } from 'crypto';
import type { StringValue } from 'ms';
import { envConfig } from '../config';
import {
  AccessTokenPayload,
  DecodedToken,
  RefreshTokenPayload,
} from '../../foundation/types/jwt.type';
import { authConfig } from '../../foundation/constants/auth.constant';

const toJwtExpiry = (value: string): StringValue => value as StringValue;

@Injectable()
export class TokenService {
  constructor(private readonly jwtService: JwtService) {}

  async signAccessToken(payload: AccessTokenPayload): Promise<string> {
    return this.jwtService.signAsync(
      { ...payload, uuid: randomUUID() },
      {
        expiresIn: toJwtExpiry(authConfig.ACCESS_TOKEN_EXPIRY),
        secret: envConfig.ACCESS_TOKEN_SECRET,
        algorithm: 'HS256',
      },
    );
  }

  async signRefreshToken(payload: RefreshTokenPayload): Promise<string> {
    return this.jwtService.signAsync(
      { ...payload, uuid: randomUUID() },
      {
        expiresIn: toJwtExpiry(authConfig.REFRESH_TOKEN_EXPIRY),
        secret: envConfig.REFRESH_TOKEN_SECRET,
        algorithm: 'HS256',
      },
    );
  }

  verifyAccessToken(token: string): Promise<DecodedToken<AccessTokenPayload>> {
    return this.jwtService.verifyAsync(token, {
      secret: envConfig.ACCESS_TOKEN_SECRET,
    });
  }

  verifyRefreshToken(
    token: string,
  ): Promise<DecodedToken<RefreshTokenPayload>> {
    return this.jwtService.verifyAsync(token, {
      secret: envConfig.REFRESH_TOKEN_SECRET,
    });
  }
}
