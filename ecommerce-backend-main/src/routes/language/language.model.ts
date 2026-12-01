import z from 'zod';
import { UserBriefSchema } from 'src/shared/data';

export const LanguageSchema = z.object({
  id: z.string().max(10),
  name: z.string(),
  createdById: z.number().nullable(),
  updatedById: z.number().nullable(),
  deletedById: z.number().nullable(),
  createdAt: z.coerce.date(),
  updatedAt: z.coerce.date(),
  deletedAt: z.coerce.date().nullable(),
});

export type LanguageType = z.infer<typeof LanguageSchema>;

// Schema for language with relations
export const LanguageWithRelationsSchema = LanguageSchema.omit({
  createdById: true,
  updatedById: true,
  deletedById: true,
}).extend({
  createdBy: UserBriefSchema.nullable(),
  updatedBy: UserBriefSchema.nullable(),
  deletedBy: UserBriefSchema.nullable(),
});

export type LanguageWithRelationsType = z.infer<
  typeof LanguageWithRelationsSchema
>;
