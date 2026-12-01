import { UserType } from 'src/shared/data';
import { SocialProvider, TypeOfVerificationCode } from 'src/shared/foundation';
import z from 'zod';

export const VerificationCodeSchema = z.object({
  id: z.number(),
  email: z.string(), // Generic identifier: stores email or phone number depending on type
  code: z.string().length(6),
  type: z.enum(TypeOfVerificationCode),
  expiresAt: z.coerce.date(),
  createdAt: z.coerce.date(),
});

export const AuthSuccessResponseSchema = z.object({
  accessToken: z.string(),
  refreshToken: z.string(),
});

export const DeviceSchema = z.object({
  id: z.number(),
  userId: z.number(),
  userAgent: z.string(),
  ip: z.string(),
  lastActive: z.coerce.date(),
  createdAt: z.coerce.date(),
  isActive: z.boolean(),
});

export const RoleSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string(),
  isActive: z.boolean(),
  createdById: z.number().nullable(),
  updatedById: z.number().nullable(),
  deletedById: z.number().nullable(),
  deletedAt: z.coerce.date().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export const RefreshTokenSchema = z.object({
  token: z.string(),
  userId: z.number(),
  deviceId: z.number(),
  expiresAt: z.coerce.date(),
  createdAt: z.coerce.date(),
});

export const SocialAccountSchema = z.object({
  id: z.number(),
  provider: z.enum(SocialProvider),
  providerId: z.string(),
  userId: z.number(),
  email: z.string().nullable(),
  name: z.string().nullable(),
  avatar: z.string().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export const UserRoleAssignmentSchema = z.object({
  userId: z.number(),
  roleId: z.number(),
  assignedById: z.number().nullable(),
  createdAt: z.coerce.date(),
  role: RoleSchema,
});

export type VerificationCodeType = z.infer<typeof VerificationCodeSchema>;
export type AuthSuccessResponseType = z.infer<typeof AuthSuccessResponseSchema>;
export type DeviceType = z.infer<typeof DeviceSchema>;
export type RoleType = z.infer<typeof RoleSchema>;
export type RefreshTokenType = z.infer<typeof RefreshTokenSchema>;
export type SocialAccountType = z.infer<typeof SocialAccountSchema>;
export type UserRoleAssignmentType = z.infer<typeof UserRoleAssignmentSchema>;
export type AuthenticatedUserType = UserType & {
  role: RoleType;
  userRoles: UserRoleAssignmentType[];
};
