import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { UserSchema } from 'src/shared/data';
import { Gender } from 'src/shared/foundation';

/**
 * Update profile — only fields the user can change themselves.
 * Phone and email changes require OTP verification via dedicated endpoints.
 */
export const UpdateProfileRequestSchema = z
  .object({
    name: UserSchema.shape.name.optional(),
    avatar: UserSchema.shape.avatar.optional(),
    dateOfBirth: z.coerce.date().optional(),
    gender: z
      .enum([Gender.MALE, Gender.FEMALE, Gender.OTHER])
      .nullable()
      .optional(),
    preferredLanguageId: z.string().max(10).nullable().optional(),
  })
  .strict();

export type UpdateProfileRequestType = z.infer<
  typeof UpdateProfileRequestSchema
>;

export class UpdateProfileRequestDto extends createZodDto(
  UpdateProfileRequestSchema,
) {}
