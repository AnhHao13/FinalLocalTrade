import z from 'zod';
import { createZodDto } from 'nestjs-zod';
import { ProfileWithLanguageSchema } from '../profile.model';

/** Profile response — omits sensitive fields, includes role and language info */
export const ProfileResponseSchema = ProfileWithLanguageSchema;

export type ProfileResponseType = z.infer<typeof ProfileResponseSchema>;

export class ProfileResponseDto extends createZodDto(ProfileResponseSchema) {}
