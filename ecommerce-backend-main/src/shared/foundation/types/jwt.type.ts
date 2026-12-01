export interface AccessTokenPayload {
  userId: number;
  deviceId: number;
  roleId: number;
  roleName: string;
  roleIds: number[];
  roleNames: string[];
}

export interface RefreshTokenPayload {
  userId: number;
}

export type DecodedToken<T> = T & {
  iat: number;
  exp: number;
};
