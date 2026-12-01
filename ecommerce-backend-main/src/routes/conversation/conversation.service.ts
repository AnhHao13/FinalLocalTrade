import { Injectable } from '@nestjs/common';
import { ConversationType } from 'src/shared/foundation';
import { envConfig } from 'src/shared/platform';
import { ConversationRepository } from './conversation.repo';
import { ConversationErrors } from './conversation.exception';
import {
  CreateConversationDto,
  SendMessageDto,
  GetMessagesQueryDto,
} from './dto/conversation.dto';

type ConversationAttachment = {
  url: string;
  type: 'IMAGE' | 'VIDEO' | 'FILE';
};

const OPENAI_SYSTEM_PROMPT = `You are a helpful e-commerce assistant. Help customers with product questions, orders, shipping, and support. Be concise and friendly. Respond in Vietnamese if the user writes in Vietnamese.`;

@Injectable()
export class ConversationService {
  constructor(private readonly conversationRepo: ConversationRepository) {}

  // ─── List user's conversations ────────────────────────────────────────────

  findUserConversations(userId: number) {
    return this.conversationRepo.findUserConversations(userId);
  }

  // ─── Create conversation ──────────────────────────────────────────────────

  async createConversation(dto: CreateConversationDto, creatorId: number) {
    const participantIds = [creatorId, ...(dto.participantIds ?? [])];
    const uniqueIds = [...new Set(participantIds)];

    const conversation = await this.conversationRepo.createConversation(
      dto.type as ConversationType,
      dto.title ?? null,
      uniqueIds,
    );

    if (dto.type === ConversationType.AI_SUPPORT) {
      await this.sendAIMessage(
        conversation.id,
        'Xin chào! Tôi có thể giúp gì cho bạn?',
      );
    }

    return conversation;
  }

  // ─── Get messages (paginated) ─────────────────────────────────────────────

  async getMessages(
    conversationId: number,
    userId: number,
    query: GetMessagesQueryDto,
  ) {
    await this.assertParticipant(conversationId, userId);

    const take = query.limit ?? 50;
    const skip = ((query.page ?? 1) - 1) * take;

    return this.conversationRepo.findMessages(conversationId, skip, take);
  }

  // ─── Send message ─────────────────────────────────────────────────────────

  async sendMessage(
    conversationId: number,
    dto: SendMessageDto,
    senderId: number,
  ) {
    await this.assertParticipant(conversationId, senderId);

    const message = await this.conversationRepo.createMessage(
      conversationId,
      senderId,
      dto.content,
      false,
      dto.attachments as ConversationAttachment[] | undefined,
    );

    await this.conversationRepo.updateLastMessageAt(conversationId, new Date());

    const conversation =
      await this.conversationRepo.findConversationType(conversationId);
    if (conversation?.type === ConversationType.AI_SUPPORT) {
      await this.generateAIReply(conversationId, dto.content);
    }

    return message;
  }

  // ─── Mark as read ─────────────────────────────────────────────────────────

  async markAsRead(conversationId: number, userId: number) {
    await this.assertParticipant(conversationId, userId);
    return this.conversationRepo.markAsRead(conversationId, userId, new Date());
  }

  // ─── AI Reply ─────────────────────────────────────────────────────────────

  private async generateAIReply(
    conversationId: number,
    latestUserMessage: string,
  ) {
    try {
      if (!envConfig.OPENAI_API_KEY) {
        return;
      }

      const history = await this.conversationRepo.findHistoryForAI(
        conversationId,
        10,
      );

      const messages = history.reverse().map((m) => ({
        role: m.isAiGenerated ? 'assistant' : 'user',
        content: m.content,
      }));

      // Ensure latest user message is appended if filtered
      if (
        !messages.find(
          (m) => m.role === 'user' && m.content === latestUserMessage,
        )
      ) {
        messages.push({ role: 'user', content: latestUserMessage });
      }

      const response = await fetch(
        'https://api.openai.com/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${envConfig.OPENAI_API_KEY}`,
          },
          body: JSON.stringify({
            model: envConfig.OPENAI_MODEL,
            messages: [
              { role: 'system', content: OPENAI_SYSTEM_PROMPT },
              ...messages,
            ],
            temperature: 0.7,
            max_tokens: 500,
          }),
        },
      );

      const data = (await response.json()) as {
        choices?: Array<{ message: { content: string } }>;
      };

      const aiContent = data.choices?.[0]?.message.content;
      if (aiContent) {
        await this.sendAIMessage(conversationId, aiContent);
      }
    } catch {
      // AI failure is non-blocking — don't surface errors to user
    }
  }

  private async sendAIMessage(conversationId: number, content: string) {
    const adminUser = await this.conversationRepo.findAdminUser();
    if (!adminUser) return;

    await this.conversationRepo.createMessage(
      conversationId,
      adminUser.id,
      content,
      true,
    );
    await this.conversationRepo.updateLastMessageAt(conversationId, new Date());
  }

  private async assertParticipant(conversationId: number, userId: number) {
    const participant = await this.conversationRepo.findParticipant(
      conversationId,
      userId,
    );
    if (!participant) throw ConversationErrors.NotParticipant();
  }
}
