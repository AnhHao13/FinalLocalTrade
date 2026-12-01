import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

const ConversationTypeEnum = z.enum([
  'DIRECT',
  'GROUP',
  'AI_SUPPORT',
  'SELLER_SUPPORT',
  'ADMIN_SUPPORT',
]);

const CreateConversationSchema = z.object({
  type: ConversationTypeEnum.default('DIRECT'),
  title: z.string().max(255).optional(),
  participantIds: z.array(z.number().int().positive()).optional(),
});

const SendMessageSchema = z.object({
  content: z.string().min(1).max(5000),
  attachments: z
    .array(z.object({ url: z.string().url(), type: z.enum(['IMAGE', 'VIDEO', 'FILE']) }))
    .optional(),
});

const ConversationIdParamSchema = z.object({
  conversationId: z.coerce.number().int().positive(),
});

const GetMessagesQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export class CreateConversationDto extends createZodDto(CreateConversationSchema) {}
export class SendMessageDto extends createZodDto(SendMessageSchema) {}
export class ConversationIdParamDto extends createZodDto(ConversationIdParamSchema) {}
export class GetMessagesQueryDto extends createZodDto(GetMessagesQuerySchema) {}
