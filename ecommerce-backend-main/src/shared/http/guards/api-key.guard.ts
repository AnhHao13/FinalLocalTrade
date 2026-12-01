import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import type { Request } from 'express';
import { AuthErrors } from 'src/routes/auth/auth.exception';
import { envConfig } from '../../platform/config';

@Injectable()
export class ApiKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const apiKey = request.headers['x-api-key'];
    const normalizedApiKey = Array.isArray(apiKey) ? apiKey[0] : apiKey;

    if (normalizedApiKey !== envConfig.SECRET_API_KEY) {
      throw AuthErrors.InvalidApiKey();
    }

    return true;
  }
}
