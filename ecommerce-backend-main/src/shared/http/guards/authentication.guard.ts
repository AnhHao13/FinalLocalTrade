import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AUTH_METADATA_KEY, AuthMetadata } from '../decorators/auth.decorator';
import { AccessTokenGuard } from './access-token.guard';
import { ApiKeyGuard } from './api-key.guard';
import { AuthMethod, GuardCondition } from '../../foundation/constants/auth.constant';
import { AuthErrors } from 'src/routes/auth/auth.exception';

@Injectable()
export class AuthenticationGuard implements CanActivate {
  private readonly guardByAuthMethod: Record<AuthMethod, CanActivate>;

  constructor(
    private readonly reflector: Reflector,
    private readonly accessTokenGuard: AccessTokenGuard,
    private readonly apiKeyGuard: ApiKeyGuard,
  ) {
    this.guardByAuthMethod = {
      [AuthMethod.BEARER]: this.accessTokenGuard,
      [AuthMethod.API_KEY]: this.apiKeyGuard,
      [AuthMethod.NONE]: { canActivate: () => true },
    };
  }

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const metadata = this.reflector.getAllAndOverride<AuthMetadata | undefined>(
      AUTH_METADATA_KEY,
      [context.getHandler(), context.getClass()],
    );

    const methods = metadata?.methods.length
      ? metadata.methods
      : [AuthMethod.BEARER];

    const condition = metadata?.options?.condition ?? GuardCondition.AND;

    const guards: CanActivate[] = methods.map((method) => {
      const guard = this.guardByAuthMethod[method];

      if (!guard) {
        throw AuthErrors.UnsupportedAuthMethod();
      }
      return guard;
    });

    if (condition === GuardCondition.OR) {
      return this.evaluateOrCondition(guards, context);
    }

    return this.evaluateAndCondition(guards, context);
  }

  private async evaluateOrCondition(
    guards: CanActivate[],
    context: ExecutionContext,
  ): Promise<boolean> {
    for (const guard of guards) {
      const allowed = await guard.canActivate(context);
      if (allowed) return true;
    }
    throw AuthErrors.NoValidAuthentication();
  }

  private async evaluateAndCondition(
    guards: CanActivate[],
    context: ExecutionContext,
  ): Promise<boolean> {
    for (const guard of guards) {
      const allowed = await guard.canActivate(context);
      if (!allowed) {
        throw AuthErrors.AuthenticationFailed();
      }
    }
    return true;
  }
}
