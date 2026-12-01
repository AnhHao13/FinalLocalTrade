import { createZodDto } from 'nestjs-zod';
import z from 'zod';
import { AuthSuccessResponseSchema } from '../auth.model';

export const RefreshTokenRequestSchema = z
  .object({
    refreshToken: z.string(),
  })
  .strict();

export const RefreshTokenResponseSchema = AuthSuccessResponseSchema;

export type RefreshTokenRequestType = z.infer<typeof RefreshTokenRequestSchema>;
export type RefreshTokenResponseType = z.infer<
  typeof RefreshTokenResponseSchema
>;

export class RefreshTokenRequestDto extends createZodDto(
  RefreshTokenRequestSchema,
) {}
export class RefreshTokenResponseDto extends createZodDto(
  RefreshTokenResponseSchema,
) {}
