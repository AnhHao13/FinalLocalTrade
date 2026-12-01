import { SetMetadata } from '@nestjs/common';
import { AuthMethod, GuardCondition } from '../../foundation/constants/auth.constant';

export const AUTH_METADATA_KEY = 'auth:config';

export interface AuthOptions {
  condition?: GuardCondition;
}

export interface AuthMetadata {
  methods: AuthMethod[];
  options?: AuthOptions;
}

export const Auth = (
  methodsOrSingle?: AuthMethod | AuthMethod[],
  options: AuthOptions = {},
): MethodDecorator & ClassDecorator => {
  const methods: AuthMethod[] = Array.isArray(methodsOrSingle)
    ? methodsOrSingle
    : methodsOrSingle !== undefined
      ? [methodsOrSingle]
      : [];

  const metadata: AuthMetadata = {
    methods,
    options:
      methods.length > 1 || options.condition !== undefined
        ? options
        : undefined,
  };

  return SetMetadata(AUTH_METADATA_KEY, metadata);
};

export const IsPublic = () => Auth(AuthMethod.NONE);
