import { z } from 'zod';
import { UserSchema } from 'src/shared/data';
import { RoleBriefSchema } from 'src/routes/role/role.model';
import { SocialProvider } from 'src/shared/foundation';

/**
 * Profile response — user data without sensitive fields, with role info.
 */
export const ProfileSchema = UserSchema.omit({
  password: true,
  totpSecret: true,
  deletedAt: true,
  deletedById: true,
}).extend({
  role: RoleBriefSchema,
});

export type ProfileType = z.infer<typeof ProfileSchema>;

/** Language brief for profile response */
export const LanguageBriefSchema = z.object({
  id: z.string(),
  name: z.string(),
});

/** Full profile response with preferred language details */
export const ProfileWithLanguageSchema = ProfileSchema.extend({
  preferredLanguage: LanguageBriefSchema.nullable(),
  twoFactorEnabled: z.boolean(),
});

export type ProfileWithLanguageType = z.infer<typeof ProfileWithLanguageSchema>;

// ============ Linked Accounts ============

export const SocialProviderEnum = z.enum([
  SocialProvider.GOOGLE,
  SocialProvider.FACEBOOK,
]);

export const SocialAccountSchema = z.object({
  id: z.number(),
  provider: SocialProviderEnum,
  providerId: z.string(),
  email: z.string().nullable(),
  name: z.string().nullable(),
  avatar: z.string().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
});

export type SocialAccountType = z.infer<typeof SocialAccountSchema>;
