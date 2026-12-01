import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AccessTokenPayload, DecodedToken } from '../../foundation/types/jwt.type';
import { REQUEST_USER_KEY } from '../../foundation/constants/auth.constant';

export const ActiveUser = createParamDecorator(
  (
    field: keyof DecodedToken<AccessTokenPayload> | undefined,
    ctx: ExecutionContext,
  ) => {
    const request = ctx.switchToHttp().getRequest();
    const user = request[REQUEST_USER_KEY] as
      | DecodedToken<AccessTokenPayload>
      | undefined;

    return field ? user?.[field] : user;
  },
);
