import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

export const MessageResponseSchema = z.object({
  message: z.string(),
});

export type MessageResponseType = z.infer<typeof MessageResponseSchema>;

export class MessageResponseDto extends createZodDto(MessageResponseSchema) {}
