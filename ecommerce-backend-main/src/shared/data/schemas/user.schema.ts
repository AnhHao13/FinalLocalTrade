import z from 'zod';
import { UserStatus, Gender } from '../../foundation/constants';

/**
 * Shared user schema — represents the validated persistence shape.
 * Uses plain validators (no transforms) since this validates DB-returned data.
 * Request DTOs should use sanitize schemas (emailSchema, passwordSchema, etc.) from utils.
 * Uses z.coerce.date() to handle both Date objects (Prisma) and ISO strings (Redis cache).
 */
export const UserSchema = z.object({
  id: z.number(),
  email: z.string().email(),
  name: z.string().min(1).max(100),
  password: z.string(),
  phoneNumber: z.string(),
  avatar: z.string().nullable(),
  dateOfBirth: z.coerce.date().nullable(),
  gender: z.enum([Gender.MALE, Gender.FEMALE, Gender.OTHER]).nullable(),
  preferredLanguageId: z.string().nullable(),
  totpSecret: z.string().nullable(),
  status: z.enum([UserStatus.ACTIVE, UserStatus.INACTIVE, UserStatus.BLOCKED]),
  roleId: z.number().positive(),
  createdById: z.number().nullable(),
  updatedById: z.number().nullable(),
  deletedById: z.number().nullable(),
  deletedAt: z.coerce.date().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type UserType = z.infer<typeof UserSchema>;

/** Brief user info (id, name, avatar) used in relational includes */
export const UserBriefSchema = z.object({
  id: z.number(),
  name: z.string(),
  avatar: z.string().nullable(),
});

export type UserBriefType = z.infer<typeof UserBriefSchema>;
