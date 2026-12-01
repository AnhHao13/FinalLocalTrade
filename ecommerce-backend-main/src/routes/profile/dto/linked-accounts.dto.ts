import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { SocialAccountSchema } from '../profile.model';

/**
 * Response DTO for listing linked social accounts.
 */
export const LinkedAccountsResponseSchema = z.array(SocialAccountSchema);
export class LinkedAccountsResponseDto extends createZodDto(
  LinkedAccountsResponseSchema,
) {}

export type LinkedAccountsResponseType = z.infer<
  typeof LinkedAccountsResponseSchema
>;
